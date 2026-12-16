package com.noir.research.security;

public interface GoogleTokenVerifier {

    GoogleIdTokenClaims verify(String idToken);
}
