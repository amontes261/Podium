<template>
  <div>
    <Head>
      <Title>Privacy | AM</Title>
      <Meta name="description" content="Privacy matters." />
    </Head>

    <div class="privacy-page">
      <article class="privacy-article">
        <h1 class="privacy-title text-gradient">Privacy</h1>

        <p class="privacy-lead">
          This site is a portfolio. It exists to show off my own work and information,
          not to collect yours. There are no ads, no analytics and no tracking, and
          nothing here is sold or shared for marketing. The little that is stored is
          there only to make a feature work.
        </p>

        <section aria-labelledby="privacy-browser">
          <h2 id="privacy-browser">What is stored in your browser</h2>
          <p>
            Everything below is functional. It keeps a feature working and is never used
            to follow you around or build a profile.
          </p>
          <div class="privacy-table-wrap">
            <table class="privacy-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Type</th>
                  <th scope="col">What it is for</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>chat_pass</code></td>
                  <td>Cookie</td>
                  <td>
                    Set after you pass the bot check on <NuxtLink to="/chat">the chat page</NuxtLink>, so you aren't asked
                    again for 20 minutes. It holds an expiry time and a signature, nothing
                    about you, and it is only sent to the chat endpoint.
                  </td>
                </tr>
                <tr>
                  <td><code>nuxt-color-mode</code></td>
                  <td>Local storage</td>
                  <td>Remembers whether you picked light mode (gross) or dark mode (better).</td>
                </tr>
                <tr>
                  <td><code>privacy-notice-dismissed</code></td>
                  <td>Local storage</td>
                  <td>Remembers that you closed the privacy notice at the bottom of the page.</td>
                </tr>
                <tr>
                  <td><code>podium-author-token</code></td>
                  <td>Local storage</td>
                  <td>
                    A random token created when you comment, so only you can edit or delete
                    your own comments and upvote once.
                  </td>
                </tr>
                <tr>
                  <td><code>podium-prefs</code></td>
                  <td>Local storage</td>
                  <td>
                    Remembers your comment settings (whether you comment anonymously, your
                    display name and email, and whether you want comment notifications) so you
                    don't retype them.
                  </td>
                </tr>
                <tr>
                  <td>chat pass timer</td>
                  <td>Local storage</td>
                  <td>Lets <NuxtLink to="/chat">the chat page</NuxtLink> know whether your 20-minute bot-check pass is still valid.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            You can clear all of this at any time from your browser's settings. The site
            keeps working, you just lose those small conveniences.
          </p>

          <div class="privacy-clear">
            <button type="button" class="privacy-clear-btn" @click="confirmOpen = true">
              Clear this site's stored data
            </button>
            <p class="privacy-clear-note" role="status">{{ clearMessage }}</p>
          </div>

          <ConfirmModal
            :show="confirmOpen"
            title="Clear stored data?"
            subtitle="This removes everything listed above from this device, including the token that lets you edit or delete comments you posted. Your theme resets to dark."
            confirm-text="Clear"
            confirm-class="confirm-danger"
            :loading="clearing"
            @cancel="confirmOpen = false"
            @confirm="clearStoredData"
          />
        </section>

        <section aria-labelledby="privacy-sent">
          <h2 id="privacy-sent">What you send when you use a feature</h2>
          <p>Nothing is collected just for visiting. These only happen when you use them:</p>
          <ul>
            <li>
              <strong>Contact form:</strong> your name, email and message, so I can read and
              answer you, plus your time zone so I know your local time.
            </li>
            <li>
              <strong>Comments:</strong> your comment and display name. An email is optional and
              is only used to tell you when your comment is approved or someone replies. It
              is never shown to anyone else.
            </li>
            <li>
              <strong>Comment reports:</strong> the reason you picked, any details you add,
              and your time zone.
            </li>
            <li>
              <strong>Chat:</strong> your messages are sent to Cloudflare's AI service to
              generate an answer. This site doesn't keep a copy of your conversation.
            </li>
          </ul>
        </section>

        <section aria-labelledby="privacy-technical">
          <h2 id="privacy-technical">Technical details kept to prevent abuse</h2>
          <p>
            Contact messages, comments, upvotes and reports also record your IP address and
            browser (user agent). That is only used to block spam, enforce limits such as one
            upvote per person, and moderate. Server logs store a shortened IP address and your
            browser type, never what you typed, query strings or cookies.
          </p>
        </section>

        <section aria-labelledby="privacy-third">
          <h2 id="privacy-third">Other services involved</h2>
          <p>
            The site is delivered through Cloudflare, which also runs the Turnstile bot check
            on the contact form, comments and chat, and provides the chat AI. Their handling of
            data is described in the
            <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare privacy policy<span class="visually-hidden"> (opens in a new tab)</span></a>.
            Fonts are served from this site itself, not from Google.
          </p>
          <p>
            Error pages, like "Page Not Found", show a random cat GIF from
            <strong>TheCatAPI</strong> (thecatapi.com), so your browser fetches it from them
            and they can see your IP address and browser.
          </p>
        </section>

        <section aria-labelledby="privacy-choices">
          <h2 id="privacy-choices">Your choices</h2>
          <p>
            If you want something you sent removed, such as a comment or a contact message,
            email me at
            <a href="mailto:contact@alexmontes.net">contact@alexmontes.net</a>
            and I'll take care of it.
          </p>
        </section>

        <p class="privacy-updated">Last updated December 23, 2026</p>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
// Everything this site keeps in localStorage is listed in app/utils/storageKeys.ts.
// Keep the table above in sync with it.
import { STORAGE_KEYS } from '~/utils/storageKeys'

const confirmOpen = ref(false)
const clearing = ref(false)
const clearMessage = ref('')

const clearStoredData = async () => {
  clearing.value = true
  let cookieCleared = true
  try {
    // The chat_pass cookie is HttpOnly, so only the server can remove it
    await $fetch('/api/chat/pass', { method: 'DELETE' })
  } catch {
    cookieCleared = false
  }

  let storageCleared = true
  try {
    for (const key of Object.values(STORAGE_KEYS)) localStorage.removeItem(key)
  } catch {
    storageCleared = false
  }

  clearing.value = false
  confirmOpen.value = false
  clearMessage.value = cookieCleared && storageCleared
    ? 'Done. This site is no longer storing anything on this device.'
    : 'Some of it could not be cleared. You can remove it from your browser\'s settings instead.'
}
</script>

<style scoped>
.privacy-page {
  min-height: calc(100vh - 80px);
  padding: 2rem 2rem 6rem;
}

.privacy-article {
  max-width: 820px;
  margin: 0 auto;
  font-size: 1.05rem;
  line-height: 1.75;
  font-weight: var(--prose-weight);
}

.privacy-title {
  font-size: clamp(2.5rem, 4vw, 3.5rem);
  font-weight: 700;
  margin-bottom: 1.5rem;
  text-align: center;
}

.privacy-lead {
  font-size: 1.2rem;
  margin-bottom: 2.5rem;
}

.privacy-article h2 {
  font-size: clamp(1.25rem, 2.5vw, 1.5rem);
  font-weight: 600;
  margin: 2.25rem 0 0.75rem;
}

.privacy-article p {
  margin: 0 0 1rem;
}

.privacy-article ul {
  margin: 0 0 1rem;
  padding-left: 1.5rem;
  list-style: disc;
}

.privacy-article li {
  margin: 0.4rem 0;
}

.privacy-article a {
  color: cornflowerblue;
  text-decoration: underline;
  text-underline-offset: 2px;
}

.privacy-article a:hover {
  opacity: 0.8;
}

.privacy-article code {
  font-size: 0.9em;
  padding: 0.1rem 0.35rem;
  border-radius: 0.3rem;
  background-color: rgba(128, 128, 128, 0.2);
}

.privacy-table-wrap {
  overflow-x: auto;
  margin: 1rem 0;
}

.privacy-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
  line-height: 1.5;
}

.privacy-table th,
.privacy-table td {
  padding: 0.65rem 0.85rem;
  text-align: left;
  vertical-align: top;
  border-bottom: 1px solid rgba(128, 128, 128, 0.3);
}

.privacy-table th {
  font-weight: 600;
  white-space: nowrap;
}

.privacy-clear {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  margin: 2rem 0 0.5rem;
}

.privacy-clear-btn {
  padding: 1rem 2.5rem;
  border: 1px solid rgba(96, 165, 250, 0.6);
  border-radius: 0.75rem;
  background-color: rgba(96, 165, 250, 0.12);
  color: var(--accent-light);
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
}

.layout-light .privacy-clear-btn {
  color: #2563eb;
}

.privacy-clear-btn:hover {
  background-color: rgba(96, 165, 250, 0.22);
  border-color: var(--accent-light);
}

.privacy-clear-btn:active {
  transform: scale(0.98);
}

.privacy-clear-note {
  min-height: 1.75rem;
  margin: 0;
  font-size: 0.95rem;
  text-align: center;
  opacity: 0.85;
}

.privacy-updated {
  margin-top: 2.5rem;
  font-size: 0.9rem;
  opacity: 0.7;
}

@media (max-width: 768px) {
  .privacy-page {
    padding: 1.5rem 1.25rem 6rem;
  }
}
</style>
