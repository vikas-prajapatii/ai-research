package com.noir.research.ai.chat;

import com.noir.research.ai.context.Citation;

import java.util.List;

/**
 * An answer together with the evidence it was allowed to use.
 *
 * @param grounded  false when no usable sources were found. The answer text
 *                  then says so; no model was called to produce it.
 * @param truncated true when relevant passages were dropped for budget, so
 *                  the answer is drawn from part of the available evidence
 */
public record GroundedAnswer(
        String content,
        List<Citation> citations,
        boolean grounded,
        boolean truncated
) {
}
