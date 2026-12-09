package com.noir.research.user;

import com.noir.research.common.ApiException;
import com.noir.research.workspace.WorkspaceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final WorkspaceRepository workspaceRepository;

    public User getById(UUID id) {
        return userRepository.findById(id).orElseThrow(() -> ApiException.notFound("User"));
    }

    public long workspaceCount(UUID userId) {
        return workspaceRepository.countByOwnerIdAndDeletedAtIsNull(userId);
    }
}
