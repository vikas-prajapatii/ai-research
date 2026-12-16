package com.noir.research.user;

import com.noir.research.common.AuditableEntity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter
@Table(name = "users")
@Setter
@NoArgsConstructor
public class User extends AuditableEntity {
    @Column(nullable = false, unique = true)
    private String email;
    @Column(nullable = true)
    private String passwordHash;
    @Column(nullable = false, length = 120)
    private String fullName;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role = UserRole.USER;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserStatus status = UserStatus.ACTIVE;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AuthProvider provider = AuthProvider.LOCAL;
    @Column(name = "google_id", unique = true, length = 128)
    private String googleId;
    @Column(nullable = false)
    private boolean emailVerified = false;

    public static User register(String email,
                                String passwordHash,
                                String fullName) {
        User user = new User();
        user.setEmail(email);
        user.setPasswordHash(passwordHash);
        user.setFullName(fullName);
        user.setProvider(AuthProvider.LOCAL);
        return user;
    }

    public static User registerWithGoogle(String email,
                                          String fullName,
                                          String googleId) {
        User user = new User();
        user.setEmail(email);
        user.setFullName(fullName);
        user.setGoogleId(googleId);
        user.setProvider(AuthProvider.GOOGLE);
        user.setEmailVerified(true);
        return user;
    }
}
