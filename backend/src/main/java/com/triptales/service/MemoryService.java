package com.triptales.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.triptales.entity.Memory;
import com.triptales.repository.MemoryRepository;

@Service
public class MemoryService {

    private final MemoryRepository memoryRepository;

    public MemoryService(MemoryRepository memoryRepository) {
        this.memoryRepository = memoryRepository;
    }

    /** @param search matches title, location or description */
    public List<Memory> getMemories(String search) {
        String query = search == null ? "" : search.trim().toLowerCase();

        return memoryRepository.findAllByOrderByDateDescCreatedAtDesc().stream()
                .filter(m -> query.isEmpty()
                        || (m.getTitle() + " " + m.getLocation() + " "
                        + (m.getDescription() == null ? "" : m.getDescription()))
                        .toLowerCase().contains(query))
                .toList();
    }

    public Memory createMemory(Memory memory) {
        memory.setId(null);
        memory.setCreatedAt(LocalDateTime.now());
        return memoryRepository.save(memory);
    }

    public void deleteMemory(Long id) {
        if (!memoryRepository.existsById(id)) {
            throw new NoSuchElementException("Memory not found with id: " + id);
        }
        memoryRepository.deleteById(id);
    }
}
