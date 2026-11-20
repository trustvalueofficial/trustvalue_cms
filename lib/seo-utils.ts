/**
 * Client-safe pure utilities for On-Page SEO & AEO Blueprint measurements
 * Zero server / node:fs dependencies
 */

/**
 * Approximate pixel width for 20px Arial font (Title SERP Desktop limit: 600px)
 */
export function estimateTitlePixels(text: string): number {
  if (!text) return 0;
  let px = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/[ijl|'!:;., ]/.test(ch)) px += 5.2;
    else if (/[frt]/.test(ch)) px += 6.5;
    else if (/[mwMWQO@#%]/.test(ch)) px += 15.5;
    else if (/[A-Z]/.test(ch)) px += 12.8;
    else px += 9.8;
  }
  return Math.round(px);
}

/**
 * Approximate pixel width for 14px Arial font (Meta Description SERP Desktop limit: 920px, Mobile limit: 680px)
 */
export function estimateDescPixels(text: string): number {
  if (!text) return 0;
  let px = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/[ijl|'!:;., ]/.test(ch)) px += 3.8;
    else if (/[mwMWQO@#%]/.test(ch)) px += 11.2;
    else if (/[A-Z]/.test(ch)) px += 9.4;
    else px += 7.2;
  }
  return Math.round(px);
}
