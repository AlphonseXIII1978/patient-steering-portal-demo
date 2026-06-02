interface MessageTree {
  [key: string]: string | MessageTree
}

function isNestedObject(value: unknown): value is MessageTree {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Overlay wins on leaf conflicts; nested keys merge recursively. */
export function mergeMessageTrees(base: MessageTree, overlay: MessageTree): MessageTree {
  const result: MessageTree = { ...base }
  for (const key of Object.keys(overlay)) {
    const overlayVal = overlay[key]
    const baseVal = base[key]
    if (isNestedObject(overlayVal) && isNestedObject(baseVal)) {
      result[key] = mergeMessageTrees(baseVal, overlayVal)
    } else {
      result[key] = overlayVal
    }
  }
  return result
}
