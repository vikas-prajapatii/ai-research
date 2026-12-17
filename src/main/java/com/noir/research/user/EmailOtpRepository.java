package com.noir.research.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface EmailOtpRepository extends JpaRepository<EmailOtp, UUID> {

    Optional<EmailOtp> findTopByEmailAndUsedAtIsNullOrderByCreatedAtDesc(String email);

    @Modifying
    @Query("update EmailOtp o set o.usedAt = :now where o.email = :email and o.usedAt is null")
    void invalidateActiveByEmail(@Param("email") String email, @Param("now") Instant now);
}
