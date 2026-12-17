package com.noir.research.chat;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChatRepository extends JpaRepository<Chat, UUID> {

    Optional<Chat> findByIdAndWorkspace_OwnerIdAndDeletedAtIsNull(
            UUID id,
            UUID ownerId
    );

    List<Chat> findAllByWorkspace_IdAndWorkspace_OwnerIdAndDeletedAtIsNullOrderByLastMessageAtDescCreatedAtDesc(
            UUID workspaceId,
            UUID ownerId
    );
}
