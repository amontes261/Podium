import { defineContentConfig, defineCollection, z } from '@nuxt/content'

// Long-form project write-ups live in content/projects/**. Each file's front matter
// feeds the ProjectDetail header, table of contents and related items. The Markdown
// body is the article itself. One catch-all page, app/pages/projects/[...slug].vue,
// renders every file, so adding a project is just adding a .md file.
const viewMeta = z.object({
  icon: z.string().optional(),
  text: z.string().optional()
})

export default defineContentConfig({
  collections: {
    projects: defineCollection({
      type: 'page',
      source: 'projects/**/*.md',
      schema: z.object({
        subtitle: z.string().optional(),
        pageTitle: z.string().optional(), // Browser tab title. Defaults to "<title> | AM"

        // Link-preview image for iMessage, Discord and others, as a /public path.
        // Defaults to the site-wide /og-image.png. Use an image on a solid background:
        // chat apps draw previews on both light & dark themes, so a transparent logo
        // vanishes on one.
        ogImage: z.string().optional(),

        // Header icon: either one image, or a dark/light pair
        projectIcon: z.string().optional(),
        iconDark: z.string().optional(),
        iconLight: z.string().optional(),

        // Draw the rounded, shadowed "app icon" tile around the header icon. Off by default.
        iconSurround: z.boolean().default(false),

        projectSlug: z.string().optional(), // Comment thread key, passed to ProjectDetail as project-slug

        // Header meta line: either one icon/text, or one each for the Extended and Summarized views
        metaIcon: z.string().optional(),
        metaText: z.string().optional(),
        metaByView: z.object({
          extended: viewMeta.optional(),
          summarized: viewMeta.optional()
        }).optional(),

        showViewToggle: z.boolean().default(false),
        showToc: z.boolean().default(true),

        // Table of contents. Each id must match a ::section{id="..."} in the body
        sections: z.array(z.object({
          id: z.string(),
          title: z.string()
        })).default([]),

        // Heading above the related items. The page shows "Related" when this is unset
        relatedTitle: z.string().optional(),

        // Optional sort dropdown for the related items. List the choices in order, the
        // first is the default. "A-Z" is always added as the last one. Each related item
        // then ranks itself per choice id in its `sort`, where 1 is first.
        relatedSorts: z.array(z.object({
          id: z.string(),
          label: z.string()
        })).optional(),

        // Related items: `image`, or an `imageDark`/`imageLight` pair
        related: z.array(z.object({
          title: z.string(),
          description: z.string(),
          link: z.string(),
          image: z.string().optional(),
          imageDark: z.string().optional(),
          imageLight: z.string().optional(),
          tags: z.array(z.string()),

          // Rank per sort id, e.g. { practical: 1, nerds: 4 }. Only read when relatedSorts is set
          sort: z.record(z.string(), z.number()).optional()
        })).default([])
      })
    }),

    // About page intro text, from content/about/index.md
    about: defineCollection({
      type: 'page',
      source: 'about/index.md',
      schema: z.object({
        image: z.string(),
        imageAlt: z.string()
      })
    }),

    // About page "Tech I've Used" data, from content/about/skills.yml
    skills: defineCollection({
      type: 'data',
      source: 'about/skills.yml',
      schema: z.object({
        categories: z.array(z.object({
          key: z.string(),
          label: z.string(),
          proficient: z.array(z.string()).default([]),
          intermediate: z.array(z.string()).default([]),
          familiar: z.array(z.string()).default([])
        })),
        aws: z.array(z.string()).default([])
      })
    }),

    // About page "My Journey" timeline, from content/about/journey.yml
    journey: defineCollection({
      type: 'data',
      source: 'about/journey.yml',
      schema: z.object({
        entries: z.array(z.object({
          date: z.string(),

          // Date shown instead when a specific filter tab is active
          dateByCategory: z.record(z.string(), z.string()).optional(),

          title: z.string(),
          image: z.string(),
          category: z.string(), // employment | school | all

          // Each detail is a subtitle line or a bullet list, tagged with the
          // filter tab it belongs to
          details: z.array(z.object({
            subtitle: z.string().optional(),
            bullets: z.array(z.string()).optional(),
            category: z.string()
          }))
        }))
      })
    }),

    // Text of public/resume.pdf, GENERATED at dev/build start by
    // modules/resume-content.ts. Not rendered on any page. It exists so search
    // and the AI index can see the resume. Don't edit content/resume.md by hand.
    resume: defineCollection({
      type: 'page',
      source: 'resume.md',
      schema: z.object({
        sourceFile: z.string(),
        sourceHash: z.string(),
        link: z.string()
      })
    })
  }
})
