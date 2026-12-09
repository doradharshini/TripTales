package com.triptales.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.triptales.dto.TimelineEvent;
import com.triptales.service.TimelineService;

@RestController
@RequestMapping("/api/timeline")
public class TimelineController {

    private final TimelineService timelineService;

    public TimelineController(TimelineService timelineService) {
        this.timelineService = timelineService;
    }

    @GetMapping
    /** GET /api/timeline?type=journal&search=lake&from=2026-01-01&to=2026-12-31 */
    public ResponseEntity<List<TimelineEvent>> getEvents(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to
    ) {
        return ResponseEntity.ok(timelineService.getEvents(type, search, from, to));
    }

    @DeleteMapping("/{type}/{id}")
    public ResponseEntity<Void> deleteEvent(
            @PathVariable String type,
            @PathVariable Long id
    ) {
        timelineService.deleteEvent(type, id);
        return ResponseEntity.noContent().build();
    }
}
