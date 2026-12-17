package com.noir.research.common;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.UUID;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApiException.class)
    public ResponseEntity<ApiResponse<Void>> handleApiException(ApiException ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ex.getField() != null
                ? ApiError.field(ex.getCode(), ex.getMessage(), ex.getField())
                : ApiError.of(ex.getCode(), ex.getMessage(), ex.getDetails());
        return ResponseEntity.status(ex.getCode().status())
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ApiResponse<Void>> handleBadCredentials(BadCredentialsException ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ApiError.of(ErrorCode.INVALID_CREDENTIALS, ex.getMessage());
        return ResponseEntity.status(ErrorCode.INVALID_CREDENTIALS.status())
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException ex) {
        String traceId = UUID.randomUUID().toString();
        FieldError fieldError = ex.getBindingResult().getFieldError();
        ApiError error = fieldError != null
                ? ApiError.field(ErrorCode.VALIDATION_FAILED, fieldError.getDefaultMessage(), fieldError.getField())
                : ApiError.of(ErrorCode.VALIDATION_FAILED, "Validation failed");
        return ResponseEntity.status(ErrorCode.VALIDATION_FAILED.status())
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiResponse<Void>> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ApiError.field(ErrorCode.VALIDATION_FAILED,
                "Invalid value for '" + ex.getName() + "'", ex.getName());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleUnreadableBody(HttpMessageNotReadableException ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ApiError.of(ErrorCode.VALIDATION_FAILED, "Malformed or unreadable request body");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler({MissingServletRequestPartException.class, MissingServletRequestParameterException.class})
    public ResponseEntity<ApiResponse<Void>> handleMissingRequestPart(Exception ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ApiError.of(ErrorCode.VALIDATION_FAILED, ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiResponse<Void>> handleMethodNotAllowed(HttpRequestMethodNotSupportedException ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ApiError.of(ErrorCode.VALIDATION_FAILED, ex.getMessage());
        return ResponseEntity.status(HttpStatus.METHOD_NOT_ALLOWED)
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleNotFound(NoResourceFoundException ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ApiError.of(ErrorCode.NOT_FOUND, "Endpoint not found");
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
        String traceId = UUID.randomUUID().toString();
        ApiError error = ApiError.of(ErrorCode.FILE_TOO_LARGE, "Uploaded file exceeds maximum allowed size");
        return ResponseEntity.status(ErrorCode.FILE_TOO_LARGE.status())
                .body(ApiResponse.error(error, traceId));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleUnexpected(Exception ex) {
        String traceId = UUID.randomUUID().toString();
        log.error("Unhandled exception [traceId={}]", traceId, ex);
        ApiError error = ApiError.of(ErrorCode.INTERNAL, "An unexpected error occurred");
        return ResponseEntity.status(ErrorCode.INTERNAL.status())
                .body(ApiResponse.error(error, traceId));
    }
}
