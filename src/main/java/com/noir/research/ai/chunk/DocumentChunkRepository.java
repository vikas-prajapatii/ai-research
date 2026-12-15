package com.noir.research.ai.chunk;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface DocumentChunkRepository extends JpaRepository<DocumentChunk, UUID> {

    List<DocumentChunk> findByDocumentIdOrderByChunkIndex(
            UUID documentId);

    long countByDocumentId(UUID documentId);

    // bulk delete: the derived deleteBy... would load every row first
    @Modifying
    @Query("delete from DocumentChunk c " +
            "where c.documentId = :documentId")
    void deleteByDocumentId(@Param("documentId") UUID documentId);
}
