// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    devtools: { enabled: true },
    modules: [
      '@nuxt/ui',
      '@nuxt/content',
      '@nuxt/image',
      'vuetify-nuxt-module',
      '@nuxtjs/device',
    ],
    css: ['~/assets/css/main.css', 'vuetify/styles'],
    vuetify: {
        // optional custom options
        moduleOptions: {
        // e.g. auto-import, etc.
        },
        vuetifyOptions: {
        // component + directive registration, etc.
          theme: {
            defaultTheme: 'dark',
            themes: {
              dark: {
                colors: {
                  background: '#111111',
                  surface: '#111111',
                }
              }
            }
          }
        }
    },
    colorMode: {
      preference: 'dark',
      fallback: 'dark',
      classSuffix: ''
    }
})