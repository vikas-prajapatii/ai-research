package com.noir.research.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String mail);
    Optional<User> findByGoogleId(String googleId);
    boolean existsByEmail(String mail);
//    List<User> findAllByStatus(UserStatus status);
}
