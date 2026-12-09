package com.noir.research.user;

import com.noir.research.common.ApiResponse;
import com.noir.research.security.CurrentUser;
import com.noir.research.user.dto.MeResponse;
import com.noir.research.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ApiResponse<MeResponse> me(
            @CurrentUser UUID userId) {
        User user = userService.getById(userId);
        long workspaceCount = userService.workspaceCount(userId);
        return ApiResponse.ok(new MeResponse(UserResponse.from(user), workspaceCount));
    }
}
