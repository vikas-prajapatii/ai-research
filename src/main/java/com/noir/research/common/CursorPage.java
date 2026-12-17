package com.noir.research.common;

import java.util.List;

/**
 * Cursor-paged result, ordered newest-first. {@code nextCursor} is the
 * {@code seq} to pass as {@code beforeSeq} on the following request; it is
 * {@code null} once the caller has reached the start of the chat.
 */
public record CursorPage<T>(List<T> items,
                            Long nextCursor,
                            boolean hasMore
) {
}
