package com.noir.research;

import com.noir.research.ai.chat.ChatTurnService;
import com.noir.research.ai.chat.GroundedAnswer;
import com.noir.research.ai.context.Citation;
import com.noir.research.ai.retrieve.ChunkSearchService;
import com.noir.research.ai.retrieve.RetrievedChunk;
import com.noir.research.ai.retrieve.SearchController;
import com.noir.research.chat.Chat;
import com.noir.research.chat.ChatController;
import com.noir.research.chat.ChatService;
import com.noir.research.common.CursorPage;
import com.noir.research.common.GlobalExceptionHandler;
import com.noir.research.config.CorsConfig;
import com.noir.research.config.JpaAuditingConfig;
import com.noir.research.config.JwtProperties;
import com.noir.research.document.Document;
import com.noir.research.document.DocumentController;
import com.noir.research.document.DocumentService;
import com.noir.research.document.DocumentStatus;
import com.noir.research.document.SourceType;
import com.noir.research.document.dto.DocumentContentResponse;
import com.noir.research.document.storage.PresignedUrl;
import com.noir.research.message.Message;
import com.noir.research.message.MessageController;
import com.noir.research.message.MessageService;
import com.noir.research.message.MessageStatus;
import com.noir.research.security.CurrentUserArgumentResolver;
import com.noir.research.security.JwtAuthFilter;
import com.noir.research.security.JwtService;
import com.noir.research.security.RateLimitFilter;
import com.noir.research.security.RestAccessDeniedHandler;
import com.noir.research.security.RestAuthEntryPoint;
import com.noir.research.security.SecurityConfig;
import com.noir.research.security.WebMvcConfig;
import com.noir.research.user.AuthController;
import com.noir.research.user.AuthService;
import com.noir.research.user.User;
import com.noir.research.user.UserController;
import com.noir.research.user.UserService;
import com.noir.research.user.dto.AuthResponse;
import com.noir.research.user.dto.UserResponse;
import com.noir.research.workspace.Workspace;
import com.noir.research.workspace.WorkspaceController;
import com.noir.research.workspace.WorkspaceService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.ComponentScan;
import org.springframework.context.annotation.FilterType;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(
        controllers = {
                AuthController.class,
                UserController.class,
                WorkspaceController.class,
                DocumentController.class,
                ChatController.class,
                MessageController.class,
                SearchController.class
        },
        excludeFilters = @ComponentScan.Filter(
                type = FilterType.ASSIGNABLE_TYPE,
                classes = JpaAuditingConfig.class
        )
)
@Import({
        SecurityConfig.class,
        CorsConfig.class,
        JwtService.class,
        JwtAuthFilter.class,
        RateLimitFilter.class,
        RestAuthEntryPoint.class,
        RestAccessDeniedHandler.class,
        CurrentUserArgumentResolver.class,
        WebMvcConfig.class,
        GlobalExceptionHandler.class
})
@EnableConfigurationProperties(JwtProperties.class)
@TestPropertySource(properties = {
        "app.jwt.secret=dGhpcy1pcy1hLXZlcnktc2VjdXJlLWRldmVsb3BtZW50LWp3dC1zZWNyZXQta2V5LTI1Ni1iaXRz",
        "app.jwt.access-ttl=15m",
        "app.cors.allowed-origins=http://localhost:5173"
})
class AllEndpointsWebMvcTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private WorkspaceService workspaceService;

    @MockitoBean
    private DocumentService documentService;

    @MockitoBean
    private ChatService chatService;

    @MockitoBean
    private MessageService messageService;

    @MockitoBean
    private ChatTurnService chatTurnService;

    @MockitoBean
    private ChunkSearchService chunkSearchService;

    private UUID userId;
    private UUID wsId;
    private UUID docId;
    private UUID chatId;
    private String token;
    private Workspace workspace;
    private Document document;
    private Chat chat;

    @BeforeEach
    void setUp() {
        userId = UUID.randomUUID();
        wsId = UUID.randomUUID();
        docId = UUID.randomUUID();
        chatId = UUID.randomUUID();
        token = jwtService.generateAccessToken(userId, "vikas@example.com", "USER");

        workspace = Workspace.create(userId, "Research WS", "Notes");
        ReflectionTestUtils.setField(workspace, "id", wsId);
        ReflectionTestUtils.setField(workspace, "createdAt", Instant.now());
        ReflectionTestUtils.setField(workspace, "updatedAt", Instant.now());

        document = Document.create(workspace, userId, "Paper.pdf", "Paper.pdf",
                SourceType.PDF, "application/pdf", 1024L, "sha256", "bucket", "key");
        document.setStatus(DocumentStatus.READY);
        ReflectionTestUtils.setField(document, "id", docId);
        ReflectionTestUtils.setField(document, "createdAt", Instant.now());
        ReflectionTestUtils.setField(document, "updatedAt", Instant.now());

        chat = Chat.create(workspace, userId, "Paper Q&A");
        ReflectionTestUtils.setField(chat, "id", chatId);
        ReflectionTestUtils.setField(chat, "createdAt", Instant.now());
        ReflectionTestUtils.setField(chat, "updatedAt", Instant.now());
    }

    @Test
    void publicAuthEndpointsWorkWithoutToken() throws Exception {
        UserResponse user = new UserResponse(userId, "vikas@example.com", "Vikas", "USER", "LOCAL", false, Instant.now());
        AuthResponse auth = new AuthResponse("jwt-token", user);
        when(authService.register(any())).thenReturn(auth);
        when(authService.login(any())).thenReturn(auth);
        when(authService.authenticateWithGoogle(any())).thenReturn(auth);

        mockMvc.perform(post("/api/v1/auth/register")
                        .header("X-Forwarded-For", "192.168.10.1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"vikas@example.com","password":"StrongPass1!","fullName":"Vikas"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").value("jwt-token"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .header("X-Forwarded-For", "192.168.10.2")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"vikas@example.com","password":"StrongPass1!"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(post("/api/v1/auth/google")
                        .header("X-Forwarded-For", "192.168.10.3")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"idToken":"valid-google-id-token"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        when(authService.verifyEmail(any())).thenReturn(auth);
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .header("X-Forwarded-For", "192.168.10.4")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"vikas@example.com","otp":"123456"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").value("jwt-token"));

        doNothing().when(authService).resendVerificationOtp(any());
        mockMvc.perform(post("/api/v1/auth/resend-otp")
                        .header("X-Forwarded-For", "192.168.10.5")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"vikas@example.com"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.message").isNotEmpty());

        doNothing().when(authService).forgotPassword(any());
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .header("X-Forwarded-For", "192.168.10.6")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"vikas@example.com"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.message").isNotEmpty());

        doNothing().when(authService).resetPassword(any());
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .header("X-Forwarded-For", "192.168.10.7")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token":"reset-token-123","newPassword":"StrongNewPass1!"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.message").isNotEmpty());
    }

    @Test
    void protectedEndpointsRejectMissingJwtWith401() throws Exception {
        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHORIZED"));

        mockMvc.perform(get("/api/v1/workspaces"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"Old1!","newPassword":"NewPass1!"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/workspaces/{wsId}/documents", wsId))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/workspaces/{wsId}/chats", wsId))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/chats/{chatId}/messages", chatId))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/workspaces/{wsId}/search", wsId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"query":"what is RAG?"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void authAndUserEndpointsWorkWhenAuthenticated() throws Exception {
        User user = User.register("vikas@example.com", "hashed", "Vikas");
        ReflectionTestUtils.setField(user, "id", userId);
        ReflectionTestUtils.setField(user, "createdAt", Instant.now());

        when(userService.getById(userId)).thenReturn(user);
        when(userService.workspaceCount(userId)).thenReturn(2L);
        doNothing().when(authService).changePassword(eq(userId), any());

        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.user.email").value("vikas@example.com"))
                .andExpect(jsonPath("$.data.workspaceCount").value(2));

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"OldPass1!","newPassword":"NewPass1!"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void allWorkspaceEndpointsWork() throws Exception {
        when(workspaceService.create(eq(userId), any())).thenReturn(workspace);
        when(workspaceService.listForOwner(userId)).thenReturn(List.of(workspace));
        when(workspaceService.get(wsId, userId)).thenReturn(workspace);
        when(workspaceService.update(eq(wsId), eq(userId), any())).thenReturn(workspace);
        doNothing().when(workspaceService).delete(wsId, userId);

        mockMvc.perform(post("/api/v1/workspaces")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Research WS","description":"Notes","color":"#166A76"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value(wsId.toString()))
                .andExpect(jsonPath("$.data.name").value("Research WS"));

        mockMvc.perform(get("/api/v1/workspaces")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(wsId.toString()));

        mockMvc.perform(get("/api/v1/workspaces/{wsId}", wsId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(wsId.toString()));

        mockMvc.perform(patch("/api/v1/workspaces/{wsId}", wsId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Updated WS","description":"New desc","color":"#112233"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(delete("/api/v1/workspaces/{wsId}", wsId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void allDocumentEndpointsWork() throws Exception {
        when(documentService.upload(eq(wsId), eq(userId), any(), any())).thenReturn(document);
        when(documentService.search(eq(wsId), eq(userId), any(), any(), any(), any()))
                .thenReturn(new PageImpl<>(List.of(document), PageRequest.of(0, 20), 1));
        when(documentService.get(docId, userId)).thenReturn(document);
        when(documentService.presignDownload(docId, userId))
                .thenReturn(new PresignedUrl("https://s3.example.com/file.pdf", Instant.now().plusSeconds(300)));
        when(documentService.getContent(docId, userId, 0, 20000))
                .thenReturn(new DocumentContentResponse("Hello PDF", 0, 9, 9));
        when(documentService.retry(docId, userId)).thenReturn(document);
        doNothing().when(documentService).delete(docId, userId);

        MockMultipartFile file = new MockMultipartFile(
                "file", "Paper.pdf", "application/pdf", "%PDF-1.4\n".getBytes());

        mockMvc.perform(multipart("/api/v1/workspaces/{wsId}/documents", wsId)
                        .file(file)
                        .param("displayName", "Paper.pdf")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value(docId.toString()));

        mockMvc.perform(get("/api/v1/workspaces/{wsId}/documents", wsId)
                        .param("page", "0")
                        .param("size", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].id").value(docId.toString()))
                .andExpect(jsonPath("$.data.totalItems").value(1));

        mockMvc.perform(get("/api/v1/documents/{docId}", docId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(docId.toString()));

        mockMvc.perform(get("/api/v1/documents/{docId}/download", docId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.url").value("https://s3.example.com/file.pdf"));

        mockMvc.perform(get("/api/v1/documents/{docId}/content", docId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").value("Hello PDF"));

        mockMvc.perform(post("/api/v1/documents/{docId}/retry", docId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(docId.toString()));

        mockMvc.perform(delete("/api/v1/documents/{docId}", docId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void allChatEndpointsWork() throws Exception {
        when(chatService.create(eq(wsId), eq(userId), any())).thenReturn(chat);
        when(chatService.list(wsId, userId)).thenReturn(List.of(chat));
        when(chatService.get(chatId, userId)).thenReturn(chat);
        when(chatService.rename(eq(chatId), eq(userId), any())).thenReturn(chat);
        doNothing().when(chatService).delete(chatId, userId);
        doNothing().when(chatService).attachDocuments(eq(chatId), eq(userId), any());
        when(chatService.listAttachedDocuments(chatId, userId)).thenReturn(List.of(document));
        doNothing().when(chatService).detachDocument(chatId, userId, docId);

        mockMvc.perform(post("/api/v1/workspaces/{wsId}/chats", wsId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Paper Q&A","documentIds":["%s"]}
                                """.formatted(docId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.id").value(chatId.toString()));

        mockMvc.perform(get("/api/v1/workspaces/{wsId}/chats", wsId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(chatId.toString()));

        mockMvc.perform(get("/api/v1/chats/{chatId}", chatId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(chatId.toString()));

        mockMvc.perform(patch("/api/v1/chats/{chatId}", chatId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"Renamed Chat"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(post("/api/v1/chats/{chatId}/documents", chatId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"documentIds":["%s"]}
                                """.formatted(docId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(get("/api/v1/chats/{chatId}/documents", chatId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(docId.toString()));

        mockMvc.perform(delete("/api/v1/chats/{chatId}/documents/{docId}", chatId, docId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        mockMvc.perform(delete("/api/v1/chats/{chatId}", chatId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void allMessageAndSearchEndpointsWork() throws Exception {
        Message userMsg = Message.userMessage(chat, userId, "What is RAG?", 1L);
        ReflectionTestUtils.setField(userMsg, "id", UUID.randomUUID());
        ReflectionTestUtils.setField(userMsg, "createdAt", Instant.now());

        Message assistantMsg = Message.assistantMessage(chat, "RAG stands for Retrieval-Augmented Generation [1].",
                MessageStatus.COMPLETE, 2L);
        ReflectionTestUtils.setField(assistantMsg, "id", UUID.randomUUID());
        ReflectionTestUtils.setField(assistantMsg, "createdAt", Instant.now());

        Citation citation = new Citation(1, docId, 0, 1, 0, 120, 0.91);
        GroundedAnswer answer = new GroundedAnswer(assistantMsg.getContent(), List.of(citation), true, false);
        when(chatTurnService.ask(chatId, userId, "What is RAG?"))
                .thenReturn(new ChatTurnService.Turn(userMsg, assistantMsg, answer));

        when(messageService.list(eq(chatId), eq(userId), any(), anyInt()))
                .thenReturn(new CursorPage<>(List.of(assistantMsg, userMsg), null, false));

        RetrievedChunk chunk = new RetrievedChunk(docId, 0, "RAG passage", 0.88, 1, 0, 11);
        when(chunkSearchService.searchWorkspace(eq(wsId), eq(userId), any()))
                .thenReturn(List.of(chunk));

        mockMvc.perform(post("/api/v1/chats/{chatId}/messages", chatId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"content":"What is RAG?"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.userMessage.seq").value(1))
                .andExpect(jsonPath("$.data.assistantMessage.seq").value(2))
                .andExpect(jsonPath("$.data.citations[0].marker").value(1))
                .andExpect(jsonPath("$.data.grounded").value(true));

        mockMvc.perform(get("/api/v1/chats/{chatId}/messages", chatId)
                        .param("limit", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.items[0].seq").value(2))
                .andExpect(jsonPath("$.data.hasMore").value(false));

        mockMvc.perform(post("/api/v1/workspaces/{wsId}/search", wsId)
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"query":"What is RAG?","documentIds":["%s"],"topK":5}
                                """.formatted(docId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].documentId").value(docId.toString()))
                .andExpect(jsonPath("$.data[0].score").value(0.88));
    }

    @Test
    void invalidInputsReturnClientErrorStatusesInsteadOf500() throws Exception {
        // Invalid UUID in path variable -> 400
        mockMvc.perform(get("/api/v1/workspaces/not-a-uuid")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        // Malformed JSON body -> 400
        mockMvc.perform(post("/api/v1/workspaces")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{invalid-json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        // Missing required multipart part -> 400
        mockMvc.perform(multipart("/api/v1/workspaces/{wsId}/documents", wsId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"));

        // Invalid HTTP method -> 405
        mockMvc.perform(delete("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isMethodNotAllowed());

        // Unknown route -> 404
        mockMvc.perform(get("/api/v1/does-not-exist")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
    }
}
