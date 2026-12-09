package com.triptales.triptales_backend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.test.web.server.LocalServerPort;

import com.triptales.TriptalesBackendApplication;

@SpringBootTest(classes = TriptalesBackendApplication.class, webEnvironment = WebEnvironment.RANDOM_PORT)
class ApiFlowTests {

    @LocalServerPort
    int port;

    private final HttpClient http = HttpClient.newHttpClient();

    private HttpResponse<String> call(String method, String path, String json) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Content-Type", "application/json");
        b.method(method, json == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json));
        return http.send(b.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String q(String v) {
        return URLEncoder.encode(v, StandardCharsets.UTF_8);
    }

    private static long idOf(String json) {
        var m = java.util.regex.Pattern.compile("\"id\":(\\d+)").matcher(json);
        assertTrue(m.find(), json);
        return Long.parseLong(m.group(1));
    }

    private String trip(String name, String dest, LocalDate start, LocalDate end) {
        return "{\"tripName\":\"" + name + "\",\"destination\":\"" + dest + "\",\"startDate\":\"" + start
                + "\",\"endDate\":\"" + end + "\",\"budget\":5000}";
    }

    @Test
    void tripsFiltersExpensesAndCascadeDelete() throws Exception {
        LocalDate today = LocalDate.now();

        // validation -> 400 JSON
        assertEquals(400, call("POST", "/api/trips", "{\"tripName\":\"\"}").statusCode());
        assertEquals(400, call("POST", "/api/trips",
                trip("Bad", "X", today.plusDays(5), today.plusDays(1))).statusCode());

        // status is derived from dates
        var upcoming = call("POST", "/api/trips", trip("Goa Beach", "Goa", today.plusDays(10), today.plusDays(14)));
        var ongoing = call("POST", "/api/trips", trip("Ooty Hills", "Ooty", today.minusDays(1), today.plusDays(2)));
        var done = call("POST", "/api/trips", trip("Old Delhi", "Delhi", today.minusDays(20), today.minusDays(15)));
        assertEquals(201, upcoming.statusCode());
        assertTrue(upcoming.body().contains("\"status\":\"Upcoming\""));
        assertTrue(ongoing.body().contains("\"status\":\"Ongoing\""));
        assertTrue(done.body().contains("\"status\":\"Completed\""));

        // filters
        String completed = call("GET", "/api/trips?status=Completed", null).body();
        assertTrue(completed.contains("Old Delhi") && !completed.contains("Goa Beach"));
        String searched = call("GET", "/api/trips?search=" + q("ooty"), null).body();
        assertTrue(searched.contains("Ooty Hills") && !searched.contains("Old Delhi"));

        // itinerary + expenses on a trip
        long tripId = idOf(upcoming.body());
        assertEquals(201, call("POST", "/api/trips/" + tripId + "/itinerary",
                "{\"dayNumber\":1,\"title\":\"Beach walk\",\"startTime\":\"09:00\"}").statusCode());
        assertEquals(400, call("POST", "/api/trips/" + tripId + "/itinerary",
                "{\"dayNumber\":0,\"title\":\"\"}").statusCode());
        var expense = call("POST", "/api/trips/" + tripId + "/expenses",
                "{\"title\":\"Hotel\",\"category\":\"Stay\",\"amount\":1200}");
        assertEquals(201, expense.statusCode());
        assertTrue(call("GET", "/api/trips/" + tripId + "/expenses", null).body().contains("Hotel"));
        assertEquals(400, call("POST", "/api/trips/" + tripId + "/expenses",
                "{\"title\":\"Free\",\"amount\":-5}").statusCode());

        // journal / memory / timeline filters
        assertEquals(201, call("POST", "/api/journal",
                "{\"title\":\"Sunrise\",\"date\":\"" + today + "\",\"location\":\"Goa\",\"mood\":\"Happy\",\"description\":\"Lovely\"}").statusCode());
        assertTrue(call("GET", "/api/journal?search=sunrise", null).body().contains("Sunrise"));
        assertEquals("[]", call("GET", "/api/journal?mood=Tired", null).body());
        assertEquals(201, call("POST", "/api/memories",
                "{\"image\":\"data:image/png;base64,AAAA\",\"title\":\"Shore\",\"location\":\"Goa\",\"date\":\"" + today + "\"}").statusCode());
        assertTrue(call("GET", "/api/memories?search=shore", null).body().contains("Shore"));
        String tl = call("GET", "/api/timeline?type=journal", null).body();
        assertTrue(tl.contains("Sunrise") && !tl.contains("Beach walk"));
        assertTrue(call("GET", "/api/timeline?search=beach", null).body().contains("Beach walk"));

        // deleting the trip must remove its children, not fail on foreign keys
        assertEquals(204, call("DELETE", "/api/trips/" + tripId, null).statusCode());
        assertEquals(404, call("GET", "/api/trips/" + tripId, null).statusCode());
        assertEquals(404, call("DELETE", "/api/trips/" + tripId, null).statusCode());
    }

    @Test
    void favoritesPackingOutfitsAndWishlist() throws Exception {
        LocalDate today = LocalDate.now();
        var created = call("POST", "/api/trips", trip("Bali Break", "Bali", today.plusDays(3), today.plusDays(8)));
        long tripId = idOf(created.body());
        assertTrue(created.body().contains("\"favorite\":false"));

        // favourite a trip and filter by it
        assertTrue(call("PATCH", "/api/trips/" + tripId + "/favorite", "{\"favorite\":true}").body().contains("\"favorite\":true"));
        assertTrue(call("GET", "/api/trips?favorite=true", null).body().contains("Bali Break"));
        assertTrue(call("PUT", "/api/trips/" + tripId, trip("Bali Break 2", "Bali", today.plusDays(3), today.plusDays(8)))
                .body().contains("\"favorite\":true"), "editing a trip keeps its heart");

        // memory sticker, filter and favourite
        var mem = call("POST", "/api/memories", "{\"image\":\"data:image/png;base64,AAAA\",\"title\":\"Cute cafe\",\"location\":\"Ubud\",\"date\":\""
                + today + "\",\"sticker\":\"🎀\",\"imageFilter\":\"pastel\"}");
        assertEquals(201, mem.statusCode());
        assertTrue(mem.body().contains("pastel") && mem.body().contains("🎀"));
        long memId = idOf(mem.body());
        assertEquals("[]", call("GET", "/api/memories?favorite=true&search=cafe", null).body());
        call("PATCH", "/api/memories/" + memId + "/favorite", "{\"favorite\":true}");
        assertTrue(call("GET", "/api/memories?favorite=true", null).body().contains("Cute cafe"));

        // packing list
        var item = call("POST", "/api/trips/" + tripId + "/packing", "{\"name\":\"Sunscreen\",\"category\":\"Skincare\"}");
        assertEquals(201, item.statusCode());
        long itemId = idOf(item.body());
        assertEquals(400, call("POST", "/api/trips/" + tripId + "/packing", "{\"name\":\"\"}").statusCode());
        assertTrue(call("PATCH", "/api/trips/" + tripId + "/packing/" + itemId, "{\"packed\":true}").body().contains("\"packed\":true"));
        assertTrue(call("GET", "/api/trips/" + tripId + "/packing", null).body().contains("Sunscreen"));

        // outfit planner (upsert per day)
        assertEquals(400, call("PUT", "/api/trips/" + tripId + "/outfits/1", "{}").statusCode());
        assertEquals(200, call("PUT", "/api/trips/" + tripId + "/outfits/1", "{\"description\":\"White sundress\"}").statusCode());
        call("PUT", "/api/trips/" + tripId + "/outfits/1", "{\"description\":\"Floral dress\"}");
        String outfits = call("GET", "/api/trips/" + tripId + "/outfits", null).body();
        assertTrue(outfits.contains("Floral dress") && !outfits.contains("White sundress"));

        // wishlist
        var wish = call("POST", "/api/wishlist", "{\"destination\":\"Santorini\",\"emoji\":\"🌊\"}");
        assertEquals(201, wish.statusCode());
        long wishId = idOf(wish.body());
        assertEquals(400, call("POST", "/api/wishlist", "{\"destination\":\" \"}").statusCode());
        assertTrue(call("PATCH", "/api/wishlist/" + wishId, "{\"done\":true}").body().contains("\"done\":true"));
        assertTrue(call("GET", "/api/wishlist?done=true&search=santo", null).body().contains("Santorini"));
        assertEquals("[]", call("GET", "/api/wishlist?done=false", null).body());
        assertEquals(204, call("DELETE", "/api/wishlist/" + wishId, null).statusCode());

        // deleting the trip removes packing + outfits too (no FK errors)
        assertEquals(204, call("DELETE", "/api/trips/" + tripId, null).statusCode());
    }
}
