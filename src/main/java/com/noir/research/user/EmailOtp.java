package com.noir.research.user;

import com.noir.research.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
        name = "email_otps",
        indexes = @Index(name = "idx_email_otps_email", columnList = "email")
)
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EmailOtp extends BaseEntity {

    @Column(name = "user_id", nullable = false, updatable = false)
    private UUID userId;

    @Column(nullable = false, updatable = false)
    private String email;

    @Column(name = "otp_hash", nullable = false, updatable = false, length = 64)
    private String otpHash;

    @Column(name = "expires_at", nullable = false, updatable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private int attempts = 0;

    @Column(name = "used_at")
    private Instant usedAt;

    public static EmailOtp create(UUID userId, String email, String otpHash, Instant expiresAt) {
        EmailOtp otp = new EmailOtp();
        otp.userId = userId;
        otp.email = email;
        otp.otpHash = otpHash;
        otp.expiresAt = expiresAt;
        return otp;
    }

    public boolean isExpired(Instant now) {
        return now.isAfter(expiresAt);
    }

    public boolean isUsed() {
        return usedAt != null;
    }
}
