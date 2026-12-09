package com.triptales.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    /** Forward every client-side route (no file extension, not /api) to the React app. */
    @GetMapping({"/", "/{path:[^\\.]*}", "/trip/{id}", "/trip/{id}/edit"})
    public String forwardToFrontend() {
        return "forward:/index.html";
    }
}
