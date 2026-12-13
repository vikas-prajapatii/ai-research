package com.noir.research.document;
import com.noir.research.common.ApiException;
import com.noir.research.common.ErrorCode;
import com.noir.research.config.LimitsProperties;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.tika.Tika;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Component
@RequiredArgsConstructor
public class DocumentValidator {

    private final LimitsProperties limitsProperties;
    private final Tika tika = new Tika();

    public record ValidatedUpload(SourceType sourceType,
                                  String mimeType,
                                  long sizeBytes,
                                  String checksumSha256) {
    }

    public ValidatedUpload validate(MultipartFile file) {
        if (file.isEmpty()) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "The uploaded file is empty");
        }
        if (file.getSize() > limitsProperties.maxFileBytes()) {
            throw new ApiException(ErrorCode.FILE_TOO_LARGE,
                    "This file is larger than the " + (limitsProperties.maxFileBytes() / (1024 * 1024)) + " MB limit");
        }
        if (!"pdf".equals(extensionOf(file.getOriginalFilename()))) {
            throw new ApiException(ErrorCode.UNSUPPORTED_TYPE, "Only PDF files are accepted");
        }

        String detectedMime = detectMime(file);
        if (!"application/pdf".equals(detectedMime)) {
            throw new ApiException(ErrorCode.CONTENT_MISMATCH, "The file's content doesn't match its extension");
        }

        assertReadablePdf(file);

        String checksum = sha256(file);
        return new ValidatedUpload(SourceType.PDF, detectedMime, file.getSize(), checksum);
    }

    private String extensionOf(String filename) {
        if (filename == null || !filename.contains(".")) {
            return "";
        }
        return filename.substring(
                filename.lastIndexOf('.') + 1).toLowerCase();
    }

    private String detectMime(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
            return tika.detect(in, file.getOriginalFilename());
        } catch (IOException e) {
            throw new ApiException(ErrorCode.UNSUPPORTED_TYPE, "Could not read the uploaded file");
        }
    }

    private void assertReadablePdf(MultipartFile file) {
        try {
            byte[] bytes = file.getBytes();
//            PDDocument is basically PDFBox's Java representation of the opened PDF.
            try (PDDocument document = Loader.loadPDF(bytes)) {
                if (document.isEncrypted()) {
                    throw new ApiException(ErrorCode.UNREADABLE_PDF, "This PDF is password protected");
                }
                if (document.getNumberOfPages() > limitsProperties.maxPdfPages()) {
                    throw new ApiException(ErrorCode.UNREADABLE_PDF,
                            "This PDF has more than " + limitsProperties.maxPdfPages() + " pages");
                }
            }
        } catch (InvalidPasswordException e) {
            throw new ApiException(ErrorCode.UNREADABLE_PDF, "This PDF is password protected");
        } catch (IOException e) {
            throw new ApiException(ErrorCode.UNREADABLE_PDF, "This PDF could not be opened");
        }
    }

    private String sha256(MultipartFile file) {
        try (InputStream in = file.getInputStream()) {
//            MessageDigest is a Java class that calculates cryptographic hashes.
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            try (DigestInputStream digestStream = new DigestInputStream(in, digest)) {
                digestStream.transferTo(java.io.OutputStream.nullOutputStream());
            }
            return HexFormat.of().formatHex(digest.digest());
        } catch (IOException | NoSuchAlgorithmException e) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED, "Could not read the uploaded file");
        }
    }
}
