package com.noir.research.workspace;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface WorkspaceRepository extends JpaRepository<Workspace, UUID> {

    long countByOwnerIdAndDeletedAtIsNull(UUID ownerId);
}
