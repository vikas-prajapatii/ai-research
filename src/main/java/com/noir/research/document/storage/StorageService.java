package com.noir.research.document.storage;

import java.io.InputStream;
import java.time.Duration;

public interface StorageService {


    void put(String key, InputStream data, long contentLength, String contentType);
    InputStream get(String key);
    String getAsString(String key);
    PresignedUrl presignGet(String key, Duration ttl);
    void delete(String key);
    void deletePrefix(String prefix);
    boolean exists(String key);
}
