package com.noir.research.user;

import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.RegisterRequest;
import com.noir.research.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    @Transactional
    public AuthResponse register(RegisterRequest request){
        String email = request.email().trim().toLowerCase();
        if(userRepository.existsByEmail(email)){
            throw new ApiException(ErrorCode.ALREADY_EXISTS,
                    "An account with this email already exist");
        }
        if (CommonPassword.LIST.contains(
                request.password().toLowerCase())) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED,
                    "That password is too common — choose another");
        }
        User user = User.register(email,
                passwordEncoder.encode(request.password()), request.fullName().trim());
        user = userRepository.save(user);

        return toAuthResponse(user);
    }
    private AuthResponse toAuthResponse(User user){
        return new AuthResponse("dummy access token", UserResponse.from(user));
    }
}
