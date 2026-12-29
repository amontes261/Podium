// True while the site shows its dark theme, as reported by @nuxtjs/color-mode
export function useIsDark() {
  const colorMode = useColorMode()
  return computed(() => colorMode.value === 'dark')
}
