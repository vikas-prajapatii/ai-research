package com.noir.research.chunk;

import java.util.List;

public interface Chunker {

    List<Chunk> chunk(String extractedText);
}
