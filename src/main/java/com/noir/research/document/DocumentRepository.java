package com.noir.research.document;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import java.util.UUID;
public interface DocumentRepository extends JpaRepository<Document, UUID> {
    Optional<Document> findByIdAndWorkspace_OwnerIdAndDeletedAtIsNull(
            UUID id, UUID ownerId);
    Optional<Document> findByIdAndDeletedAtIsNull(UUID id);
    Optional<Document> findByWorkspace_IdAndChecksumSha256AndDeletedAtIsNull(
            UUID workspaceId, String checksum);
    Optional<Document> findByIdAndWorkspace_IdAndDeletedAtIsNull(
            UUID id, UUID workspaceId);
    @Query("""
            select d from Document d
            where d.workspace.id = :workspaceId and d.deletedAt is null
              and (:status is null or d.status = :status)
              and (:sourceType is null or d.sourceType = :sourceType)
              and lower(d.displayName) like lower(concat('%', :q, '%'))
            order by d.createdAt desc
            """)
    Page<Document> search(@Param("workspaceId") UUID workspaceId,
                          @Param("status") DocumentStatus status,
                          @Param("sourceType") SourceType sourceType,
                          @Param("q") String q,
                          Pageable pageable);
}
