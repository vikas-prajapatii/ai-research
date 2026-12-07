package com.noir.research.user;

import java.util.Set;

final class CommonPassword {
    static final Set<String> LIST = Set.of(
            "password", "password1", "password123", "12345678", "123456789",
            "1234567890", "qwertyuiop", "letmein123", "welcome123", "admin1234",
            "iloveyou1", "changeme1", "abc12345", "passw0rd", "monkey123",
            "football1", "baseball1", "dragon123", "trustno1", "superman1"
    );

    private CommonPassword() {
    }
}
