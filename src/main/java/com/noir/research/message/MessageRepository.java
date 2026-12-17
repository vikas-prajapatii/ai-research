package com.noir.research.message;

import com.noir.research.chat.Chat;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface MessageRepository extends JpaRepository<Message, UUID> {

    @Query("select coalesce(max(m.seq), 0) from Message m where m.chat.id = :chatId")
    long maxSeqForChat(@Param("chatId") UUID chatId);

    List<Message> findAllByChat_IdOrderBySeqDesc(UUID chatId, Pageable pageable);

    List<Message> findAllByChat_IdAndSeqLessThanOrderBySeqDesc(UUID chatId, long beforeSeq, Pageable pageable);
}
