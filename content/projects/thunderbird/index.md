---
title: Thunderbird
subtitle: A self-hosted, open-source, scalable & redundant storage solution.
iconDark: /projects/thunderbird/logo_white.webp
iconLight: /projects/thunderbird/logo_black.webp
projectSlug: thunderbird
showViewToggle: true
metaByView:
  extended:
    icon: 🍿
    text: 30+ min read • Last Updated Dec 25, 2026
  summarized:
    icon: ⚡
    text: 10 min read • Last Updated Dec 25, 2026
sections:
  - { id: overview, title: Overview }
  - { id: problem, title: The Problem }
  - { id: goal, title: The Goal }
  - { id: options, title: The Options }
  - { id: build, title: The Build }
  - { id: operating-system, title: The Operating System }
  - { id: result, title: The Result }
  - { id: future, title: The Future Plans } # gaming or network boot rig in the future
  - { id: findings-and-takeaways, title: The Findings & Takeaways } # read update notes before upgrading, PSU rating, iGPU, diff name?...
relatedTitle: Apps I've Installed
# Dropdown choices for the list below. The first is the default. "A-Z" is always added last.
# Each item's `sort` ranks it per choice id, 1 = first.
relatedSorts:
  - { id: practical, label: Most Practical }
  - { id: nerds, label: Best for Nerds }
related:
  - title: Authentik
    description: Identity provider for single sign-on, 2FA & per-app access control
    link: /projects/thunderbird/gateway
    image: /projects/thunderbird/subproject_logos/authentik.webp
    tags: [Authentication, Authorization, SSO, OAuth]
    sort: { practical: 7, nerds: 5 }
  - title: BentoPDF
    description: A stateless, in-browser PDF toolkit
    link: /projects/thunderbird/bentopdf
    image: /projects/thunderbird/subproject_logos/bentopdf.webp
    tags: [PDF Management]
    sort: { practical: 8, nerds: 20 }
  - title: BestBot
    description: A homemade, multi-purpose Discord bot 
    link: /projects/thunderbird/bestbot
    image: /projects/thunderbird/subproject_logos/bestbot.webp
    tags: [Discord, Python, Automation]
    sort: { practical: 20, nerds: 12 }
  - title: Cloudflared
    description: A client that exposes apps like these to the internet without opening ports, via Cloudflare
    link: /projects/thunderbird/cloudflared
    image: /projects/thunderbird/subproject_logos/cloudflared.webp
    tags: [Ingress, Proxy, HTTPS, SSL]
    sort: { practical: 17, nerds: 7 }
  - title: Excalidraw
    description: A virtual whiteboard for sketching hand-drawn style diagrams & wireframes
    link: /projects/thunderbird/excalidraw
    image: /projects/thunderbird/subproject_logos/excalidraw.webp
    tags: [Whiteboard, Diagrams, Sketching]
    sort: { practical: 11, nerds: 21 }
  - title: FastAPI
    description: A Python framework for building fast, typed REST APIs
    link: /projects/thunderbird/fastapi
    image: /projects/thunderbird/subproject_logos/fastapi.webp
    tags: [APIs, REST, Python, OpenAPI]
    sort: { practical: 19, nerds: 17 }
  - title: Grafana
    description: Dashboards and alerting for visualizing metrics, logs & traces
    link: /projects/thunderbird/grafana
    image: /projects/thunderbird/subproject_logos/grafana.webp
    tags: [Dashboards, Alerting, Metrics]
    sort: { practical: 21, nerds: 13 }
  - title: Homepage
    description: A customizable dashboard that links every app here, with live status & stats widgets
    link: /projects/thunderbird/homepage
    image: /projects/thunderbird/subproject_logos/homepage.webp
    tags: [Dashboard, Bookmarks, Widgets]
    sort: { practical: 9, nerds: 15 }
  - title: Immich
    description: Photo & video backup with mobile auto-upload, face recognition & smart search
    link: /projects/thunderbird/immich
    image: /projects/thunderbird/subproject_logos/immich.webp
    tags: [Photos, Videos, Backups]
    sort: { practical: 1, nerds: 2 }
  - title: Kiro Crew
    description: Personal AI agent team that runs tasks, schedules, jobs & workers from a chat dashboard
    link: /projects/thunderbird/kirocrew
    image: /projects/thunderbird/subproject_logos/kirocrew.webp
    tags: [AI, Agents, Automation, Scheduling]
    sort: { practical: 16, nerds: 18 }
  - title: Nextcloud
    description: A private cloud for file backup & sharing, contacts & calendars
    link: /projects/thunderbird/nextcloud
    image: /projects/thunderbird/subproject_logos/nextcloud.webp
    tags: [Files, Sync, Sharing, Calendar]
    sort: { practical: 2, nerds: 3 }
  - title: Nginx Proxy Manager
    description: Web UI for managing NGINX reverse-proxy hosts with SSL
    link: /projects/thunderbird/nginx
    image: /projects/thunderbird/subproject_logos/npm.webp
    tags: [Ingress, Proxy, HTTPS, SSL, Certificates]
    sort: { practical: 18, nerds: 8 }
  - title: ONLYOFFICE
    description: Online editors for documents, spreadsheets & presentations, compatible with Word, Excel & PowerPoint
    link: /projects/thunderbird/onlyoffice
    image: /projects/thunderbird/subproject_logos/onlyoffice.webp
    tags: [Documents, Spreadsheets, Presentations, Collaboration]
    sort: { practical: 12, nerds: 22 }
  - title: Pairdrop
    description: Browser-based AirDrop-style file sharing between devices on the same network
    link: /projects/thunderbird/pairdrop
    image: /projects/thunderbird/subproject_logos/pairdrop.webp
    tags: [AirDrop, P2P]
    sort: { practical: 15, nerds: 16 }
  - title: Pi-Hole
    description: A network-wide ad & tracker blocker for all devices at the DNS-level
    link: /projects/thunderbird/pihole
    image: /projects/thunderbird/subproject_logos/pihole.webp
    tags: [Adblock, Filtering, Privacy, DNS]
    sort: { practical: 4, nerds: 4 }
  - title: Postgres
    description: Just a Postgres DB. If you know, you know.
    link: /projects/thunderbird/postgres
    image: /projects/thunderbird/subproject_logos/postgres.webp
    tags: [Database, SQL, Relational]
    sort: { practical: 23, nerds: 23 }
  - title: PrivateBin
    description: An advanced zero-knowledge paste-bin that encrypts content in-browser
    link: /projects/thunderbird/privatebin
    image: /projects/thunderbird/subproject_logos/privatebin.webp
    tags: [Paste, Encryption, Sharing]
    sort: { practical: 14, nerds: 11 }
  - title: Prometheus
    description: Time-based monitoring that scrapes metrics from services & can fire alerts on rules
    link: /projects/thunderbird/prometheus
    image: /projects/thunderbird/subproject_logos/prometheus.webp
    tags: [Metrics, Monitoring, Alerting]
    sort: { practical: 22, nerds: 14 }
  - title: Shlink
    description: A link shortener with custom slugs, QR code support & click analytics
    link: /projects/thunderbird/shlink
    image: /projects/thunderbird/subproject_logos/shlink.webp
    tags: [Link Shortening, QR Codes]
    sort: { practical: 13, nerds: 19 }
  - title: Sure
    description: A personal finance app for tracking accounts, investments, budgets & spending in one place
    link: /projects/thunderbird/sure
    image: /projects/thunderbird/subproject_logos/sure.webp
    tags: [Finance, Budgeting, Investments]
    sort: { practical: 3, nerds: 10 }
  - title: Tailscale
    description: A mesh VPN that privately links all of your devices together privately with special setup
    link: /projects/thunderbird/tailscale
    image: /projects/thunderbird/subproject_logos/tailscale.webp
    tags: [VPN, WireGuard, Mesh Networking]
    sort: { practical: 6, nerds: 1 }
  - title: Uptime Kuma
    description: An uptime monitor with public status pages & alerts when services go down
    link: /projects/thunderbird/uptimekuma
    image: /projects/thunderbird/subproject_logos/uptimekuma.webp
    tags: [Monitoring, Notifications]
    sort: { practical: 10, nerds: 6 }
  - title: Vikunja
    description: A to-do list & project manager, with Kanban boards & reminders
    link: /projects/thunderbird/vikunja
    image: /projects/thunderbird/subproject_logos/vikunja.webp
    tags: [Tasks, Projects, Kanban, Reminders]
    sort: { practical: 5, nerds: 9 }
---

::section{id="overview"}
## Overview

Thunderbird is a machine that leverages the [TrueNAS Community Edition](https://www.truenas.com/truenas-community-edition/) operating system (formerly *TrueNAS SCALE*), acting as home for data stored by my family & friends. It runs open-source containerized applications, like [NextCloud](https://nextcloud.com/) and [Immich](https://immich.app/), that provide intuitive methods for storing, accessing, manipulating & sharing data. It's configured with four 10-terabyte hard drives in a [RAIDZ1](https://www.raidz-calculator.com/what-is-raidz.aspx), which just means it provides around 27 terabytes after applied redundancy.
::

::section{id="problem"}
## The Problem

My family had relied on a [MyCloud EX4](https://support-en.wd.com/app/products/product-detailweb/p/132) by Western Digital for our storage needs for years. I assume my dad bought it before the concept of *"storage as a service"* became as popular as it's gotten today. It was a simple plug-and-play Network Attached Storage device (NAS) that worked great for a household that wanted something that *just works*. That changed in October 2021 when Western Digital decided the EX4 would not be compatible with future operating system updates, which meant our machine would lose all support, security updates, and servicing options by April 2022. To make matters worse, they even issued a firmware update that restricted it to LAN-only access, effectively cutting off connectivity from outside of our home network (even via their iOS app) -- I wasn't even able to get around it using a VPN server on my home network.

But my family and I still needed to be able to reasonably access the data on the NAS (for things like family photos). And whenever one of my parents wanted to access the server, they'd ask me since they didn't know the *"new way"* to do it. This eventually transitioned into us all accessing the server much less-often, turning it into a paperweight in my basement that just sucked-up power & sat on my home network. After 5+ years of paying for iCloud Drive to back up my schoolwork, even more time spent micro-managing my phone's storage, and learning *just enough* about application & network security to understand why this NAS became a security risk, something needed to change.
::

::section{id="goal"}
## The Goal

The requirements I'd laid down for the server's replacement evolved as I'd gained more self-hosting knowledge. I ultimately set-out on this project with the following goals, ordered based off of importance:

1. It needed to *just work*. From a perspective of *tech-savviness*, the system needed to be painfully simple to use. Essential functionality needed to be straightforward (like browsing & uploading), interfaces needed to be familiar, and the system needed to be stable (things should work on the first try). This was the bare-minimum.
2. It needed to make sense financially, and I didn't want to be locked into a recurring-payment model. Companies nowadays operate with the principle of *["you'll own nothing and be happy"](https://en.wikipedia.org/wiki/You%27ll_own_nothing_and_be_happy)*. This is a concept where subscription-based access replaces personal ownership, with the idea being that access to goods and services matters more than owning products outright. While it does free consumers from the burdens of maintenance & clutter, you lose access the second you stop paying for it, **which can include access to your data in severe cases**.
3. It needed to be fault-tolerant. Our existing NAS operated in a [RAID 5 configuration](https://nordvpn.com/cybersecurity/glossary/raid-5/?nc=24002182069&ns=google&nm=cpc&nt=&na=6727428544&gad_campaignid=24002213911&gbraid=0AAAAADwsNkSn4FLOHl-LStJZejY2tXPNv), which meant a single drive could fail and we'd lose no data. The replacement had to match or beat that reliability bar.
4. It needed long-term hardware & software support. We wouldn't've had this problem if Western Digital kept supporting the server we already had. This one's a bit more difficult since time machines and (working) crystal-balls don't exist yet, so it's hard to know when companies plan to deprecate their hardware.

::

::section{id="options"}
## The Options

:::view-only{mode="extended"}
Regardless of the above goals, I still considered each of the following options in no particular order:

::::div{style="margin-left: 2rem;"}
### 1. The Big Names (i.e, The Google & iCloud Suites)

The simplest option: just pay for storage from one of the big brands. For example, Google One and iCloud+ both offer tier'd plans with generous storage, seamless device integration, zero hardware to maintain & high availability.

**Pros:**

- It *just works*. Create an account (or log into an existing one) and you're immediately able store & access data. Both services support simple interfacing on modern smartphones and desktops.
- Sharing is effortless. Anyone can upload a file or photo and share it with others for viewing or downloading.
- No hardware to buy, configure or maintain. They handle high availability with no risk of data loss or power outages.

**Cons:**

- Neither option is free at the scale my family needs. Committing to an offsite service meant committing to a recurring monthly subscription that would only grow as our storage needs increased.
- The storage options are not versatile. For example, there's **no** option to back-up something like Mac machines via Time Machine, nor an option to fully back-up iPhones (excluding the *"important data only"* option that iCloud offers). In other words, we wouldn't get true filesystem-style liberty.
- Data privacy. These tech giants are assumed to have departments dedicated to data security, but the cloud is just someone else's computer. No one *truly* knows what happens to their data once it lands on someone else's servers, especially with the increase in unsolicited, mandatory AI garbage that some of these companies push onto consumers' devices without warning. If I went with this option, Apple's [commitment to privacy](https://www.apple.com/privacy/) made me lean towards the iCloud Suite.
- Vendor lock-in. Migrating tons of data between providers is painful, and you're always at risk of pricing changes or hardware discontinuations.
- Limited customization. You get the features that these companies offer without the ability to run your own appications or even request features. I mean, you can *try* requesting a feature from them, but good luck.
::::

::::div{style="margin-left: 2rem;"}
### 2. Pre-Built Onsite NAS (Synology, QNAP, UGREEN, WD)

This option meant just replacing our existing server with new one, which would be a rinse & repeat of what we did with the last server. Some hobbyists nowadays go down this route: they buy purpose-built enclosures with dedicated own operating systems & app ecosystems from companies like [Synology](https://www.synology.com/en-us/support/nas_selector), QNAP, and more recently [UGREEN](https://www.ugreen.com/pages/nasync). The only thing left after buying the box is to slot in drives & follow a setup wizard.

**Pros:**

- These typically come with polished, user-friendly software and a web-based user interface. Synology's [DiskStation Manager (DSM)](https://www.synology.com/en-global/dsm) is notably regarded as one of the best NAS operating systems available at the time of writing this.
- They typically have large app ecosystems. This can range from photo management, media streaming, file syncing, surveillance and more, and all are available through a built-in app manager.
- The hardware's compact & typically quiet, power-efficient and designed specifically for always-on home use.

**Cons:**

- This fails to solve the *long-term support* problem. These are still proprietary systems, which means the manufacturer decides when to stop supporting the hardware, and brings us full-circle. Plus, brands like Snology have a history of dropping older models from new DSM versions, which is exactly what happened with our Western Digital server.
- Limited hardware upgradability. Most consumer NAS units have soldered components and no expansion abilities. You're stuck with whatever specificaitons & features the manufacturer designed the server with, even after time goes by.
- It can get pricey based on your hardware. A diskless 4-bay Synology unit can run $300-$500+ and you still need to buy the drives separately. I guess you're paying for the engineering, but for the same money you can likely build something more-powerful.
- Proprietary redundancy implementations. Something like [Synology Hybrid Raid (SHR)](https://kb.synology.com/vi-in/DSM/tutorial/What_is_Synology_Hybrid_RAID_SHR) can make it difficult to recover data if the NAS-itself fails and you try to read the data on the drives elsewhere.
::::

::::div{style="margin-left: 2rem;"}
### 3. A Custom-Built Onsite Storage Server

The DIY route: build a server from scratch with off-the-shelf computer components and install dedicated software. One of the most popular operating system families I found while scoping this project out was TrueNAS, with [TrueNAS Legacy](https://www.truenas.com/truenas-legacy/) (formerly *TrueNAS CORE*) being the most stable at the time. At the time, it was the older & less-polished version of TrueNAS Community Edition. Both are built on the [ZFS filesystem](https://forum.level1techs.com/t/zfs-guide-for-starters-and-advanced-users-concepts-pool-config-tuning-troubleshooting/196035/), offering flexible expansion through adding new disk groups (*vdevs*) or replacing existing drives with larger ones without downtime. This option provides extensive control over hardware, software & data (more details in the [Operating System section](#operating-system)). The following pros & cons were built assuming TrueNAS would be the chosen operating system:

**Pros:**

- Complete hardware freedom. Choose all of your own computer parts and make the system as powerful as your heart desires. Plus you can upgrade any component at any time without being locked into a proprietary ecosystem.
- TrueNAS uses the ZFS filesystem, which is one of the most robust filesystems available. It has built-in data integrity verification (checksumming), backups (snapshots), and [RAIDZ](https://www.45drives.com/community/articles/RAID-and-RAIDZ/) configurations that eliminate the [write-hole problem](https://www.raid-recovery-guide.com/raid5-write-hole.aspx) that *RAID 5* suffers from, which was the same RAID configuration my Western Digital NAS used.
- TrueNAS Community Edition natively supports [Docker containers](https://www.docker.com/resources/what-container/), which makes it simple to manage popular, containerized applications like as [Nextcloud](https://nextcloud.com/), [Immich](https://immich.app/), [Plex](https://www.plex.tv/), and more.
- No recurring cost beyond electricity. The software is free & the hardware is yours forever.
- No concerns regarding losing long-term support from a vendor. TrueNAS is open-source, which means the community could continue development if its creator disappeared tomorrow. All data would sit on standard ZFS pools, which are readable by any system that supports the filesystem.

**Cons:**

- This has a much-steeper learning curve. Building the hardware, installing the operating system, configuring the data pool(s), setting up networking, and managing app containers requires significant technical knowledge over something as simple as plugging in a brand-name server.
- Higher upfront cost. A capable server build (with things like [server-grade memory](https://www.corsair.com/us/en/explorer/diy-builder/memory/what-is-ecc-memory/?srsltid=AfmBOopknbTQBwesiIAu29GKQoWAl7QJRyaJD1nLh3qXopi4EI0xPRVP) & multiple drives) can get pricey.
- **You become your own IT department**. Hardware failures, software updates, backup strategies, and most-importantly *security* are all on you. And you also become the support hotline for all of your users.
- The hardware often has a larger physical footprint and consumes more power than a compact pre-built NAS. It's hard to beat the impressive hardware & electrical engineering and manufacturing processes of most pre-built hardawre.
::::
:::

After weighing all of the options & bringing the goals/requirements back into the picture, the custom-built NAS route made the most sense. The upfront investment in time & money may have been vast, but the long-term benefits (no subscriptions, no vendor lock-in, full hardware control, a filesystem I could trust & a life-changing hobby) made it the most sensible choice.
::

::section{id="build"}
## The Build

The decision to go down the DIY route meant it was time for me to source & build a computer for my very first time -- exciting! The whole concept of self-hosting was extremely new to me at the time. The first stage of the plan involved researching components based on the following:

- The server needed a minumum of ~9TB of usable space. I assumed I'd need double that to keep the system future-proof for about 10-20 years. However I failed to realize that *future-proofing"* here was unnecessary given the ZFS filesystem's scalability (more info on this in the [Findings & Takeaways](#findings-and-takeaways) section).
- Staying below $1500 all-in, even considering the above. That was the hard cutoff.
- I conveniently have a server rack at home, so I decided this build should live in that rack. A rack-mountable case for the server made sense.
- The quieter I could keep the server the better. I mostly didn't want the server to be obnoxiously loud.
- At first, I assumed I didn't need much processing power for something as simple as file storage and viewing. However I was unaware of the ability to run containerized applications for more-intuitive data interfacing, plus each application needs its own compute resources.

:::view-only{mode="extended"}
### Storage

Since I didn't need any high-end or specific internal components, I thought it made the most sense to work backwards from the hard drives & the case. I decided on using Hard Disk Drives (HDDs) over Solid State Drives (SSDs) due to the price difference -- SSDs get exponentially more expensive as you go up in storage tiers for marginal benefits (especially considering my family's use cases). The brand I've trusted for storage overall has been Western Digital, with Seagate as a close second. Since I wanted disk redundancy and ~20TB of total storage... I decided to overshoot that with four [10TB WD RED Pro](https://www.westerndigital.com/products/internal-drives/wd-red-pro-sata-hdd?sku=WD103KFBX) drives, totaling to about 40TB of raw space & ~27TB of redundant space. At the time (2023), this ran me a total of $870 **post-tax**. As mentioned, this ended up being the most expensive part of the build, so it only gets cheaper from here. I would've probably saved a ton of money had I realized how scalable the ZFS filesystem was & just opted smaller drives. At the time of writing this, 8TB SSDs were/are the highest consumer-available storage size, and four of those would've likely cost a bit over $2,000. As of 2026 during *[RAMageddon](https://www.escudodigital.com/en/latest-reports/rammageddon-ai-unleashing-global-chip-crisis.html)*, that's still the highest consumer-grade equivalent storage size, except that price gets you **only one** 8TB SSD. Could've been a pretty good resale opportunity... but who knew.

### Case

::::inline-image
---
src:
  - /projects/thunderbird/rosewill_server_chasis.webp
  - /projects/thunderbird/fractal_node_chasis.webp
alt: [Rosewill, Fractal]
caption:
  - Rosewill 2U Server Chassis
  - Fractal Design Node 804
textSide: left
height: ['15rem', '']
---
At first I tried to find a case only [1 rack-unit (1U)](https://en.wikipedia.org/wiki/Rack_unit) in height, but I'd realized that was either too expensive to source or it didn't really work with what I planned. I opted for an open-box [Rosewill 2U Server Chassis](https://www.rosewill.com/rosewill-rgmp-500/p/9SIA072GJ92852) on Newegg. It worked out since it was rack-mountable, supported 4 HDDs, and came with fans. It added about $116 to the overall cost of the build, and ended up restricting the motherboard to be of the Micro ATX form factor.

Though after a while of dealing with extremely poor Internet Service Provider reliability, I ended up moving the server to a backup location with better & more-reliable internet service (more info in the [Findings & Takeaways](#findings-and-takeaways) section), regardless of the fact that it's not expected to remain there forever. This new place also didn't have a rack to house the 2U case, and the new location honestly didn't make sense for me to get a rack. Since this was more of a miscellaneous change, I omitted it from the build's overall price-breakdown. I opted for a [Fractal Design Node 804](https://www.bhphotovideo.com/c/product/1561261-REG/fractal_design_fd_ca_node_804_bl_w_node_804_microatx_chassis.html). It's a bit pricy (closer to $150)... and it's big & ugly. But it worked on a time crunch & since it supported every component I'd already sourced. In hindsight, I would've liked to design & 3D print a custom case... now THAT would've been cool.
::::

### CPU & Motherboard & RAM

I found it easier to narrow down RAM choices by first picking a motherboard, which was easier to narrow down by first picking a CPU. I assumed I didn't need a very powerful CPU since I expected the server to just be for simple file storage & media viewing, with no expectation of needing more compute power. I fortunately ended up getting an [Intel Xeon E5-1650 v4](https://www.intel.com/content/www/us/en/products/sku/92994/intel-xeon-processor-e51650-v4-15m-cache-3-60-ghz/specifications.html), an old but powerful CPU with good reviews. The benefit of getting older CPUs: this one once had a recommended consumer price of $621, but I was able to find one on eBay for a total of $26.12 post-tax. This choice restricted the build to a motherboard with an *LGA 2011v3* socket.

At this point, the motherboard is now restricted to the Micro ATX form factor, the LGA 2011v3 CPU socket and needed to support at least 4 SATA drives. Additionally, I wanted the motherboard to have reasonable ethernet (Gigabit ethernet) and support at least 1 NVMe drive. There were plenty of options, but I ended up going for a [MACHINIST X9 Motherboard](https://ebay.us/m/FXvs72) since it was cheap. Many people advise against *"cheaping out"* when buying motherboards, but I figured this machine wouldn't be pushing crazy power so it was a risk I was willing to take. It cost roughly $105 post-tax, and added the DDR4 generation to the list of RAM choice restrictions.

There are only so many RAM choices at this point. I went with the [A-Tech 32GB DDR4 ECC 2400 MHz Kit](https://atechmemory.com/collections/ddr4-memory-ram/products/32gb-kit-2x-16gb-ddr4-2400-pc4-19200-sodimm-2rx8-laptop-memory-ram) as it was fairly cheap and checked all the boxes I needed -- and only cost me $86 post-tax, which is great by today's expectations.

### GPU (Optional)

In order to progress through the TrueNAS install wizard (as well as debug issues with the system when I can't remote-in), I needed some way to hook the machine up to a screen. Unfortunately, my chosen motherboard & CPU lacked both an HDMI port & integrated graphics. Thus, I spent about $46 on a low-powered *Lenovo Radeon* graphics card that supported [VGA](https://en.wikipedia.org/wiki/VGA_connector) (long story), HDMI, and fit in my 2U case. In hindsight, I would've likely been much better off with an [IP KVM](https://www.intel.com/content/www/us/en/learn/what-is-kvm-over-ip.html).

### Power Supply, Boot/Cache Drives & CPU Heatsink

The main components are sourced at this point. My initial criteria for the power supply was that it should be rated no less than 1.5x higher than the machine's expected maximum power draw, have a reasonable [power efficiency rating](https://help.corsair.com/hc/en-us/articles/14641912717453-PSU-Efficiency-Ratings-Explained), and be Japanese... numerous online sources note that Japanese power supplies are the best. I estimated the peak power consumption to be no more than 250 watts, so my power supply had to be rated for no less than 375W. Since I still had a future-proofing mindset, I went with a [MSI MPG A650GF](https://www.msi.com/Power-Supply/MPG-A650GF), a 650W 80PLUS Gold Japanese power supply for about $117 post-tax.

This leaves the boot/cache drive, heatsink & some cables. My original plan was to boot the system from a USB stick, get a NVME cache drive and get a completely passive heatsink -- somehow this was where reasonable decision-making abruptly ended. I followed this setup, but either TrueNAS or my motherboard did not agree with the USB-booting idea, and ended up needing to use the cache drive I sourced (the [500GB WD Red SN700 SSD](https://www.tomshardware.com/reviews/wd-red-sn700-review)) as one heck of an overkill boot drive, for about $70. The [Supermicro SNK-P0048P](https://store.supermicro.com/us_en/2u-passive-cpu-cooler-snk-p0048p.html) CPU heatsink ran me about $17 -- it works, but could be better (foreshadowing).

### All Together...
:::

:::inline-image
---
src:
  - /projects/thunderbird/v1_progression.webp
  - /projects/thunderbird/v1_result.webp
alt: [Progress, Server]
caption:
  - Progression photo
  - The Finished Product
textSide: left
width: ['', '35rem']
height: ['28rem', '']
---
Putting it all together made me realize just how ambitious it was stuffing all this hardware into a 2U case. It all fit, but it's all extremely close quarters & just a reminder of how much we underestimate the hardware engineering of these mass-fabricated pre-constructed server bodies. I ultimately ended up staying $47 below the budget-cap, even with quite a bit of future-proofing:

| Component | Qty | Total Cost |
| --- | --- | --- |
| [WD Red Pro 10TB HDD](https://www.westerndigital.com/products/internal-drives/wd-red-pro-sata-hdd) | 4 | $870 |
| [Rosewill 2U Server Chassis](https://www.rosewill.com/rosewill-rgmp-500/p/9SIA072GJ92852) | 1 | $116 |
| [Intel Xeon E5-1650 v4](https://www.intel.com/content/www/us/en/products/sku/92994/intel-xeon-processor-e51650-v4-15m-cache-3-60-ghz/specifications.html) | 1 | $26 |
| [MACHINIST X9 Motherboard](https://ebay.us/m/FXvs72) | 1 | $105 |
| [A-Tech 32GB DDR4 ECC 2400 MHz Kit](https://atechmemory.com/collections/ddr4-memory-ram/products/32gb-kit-2x-16gb-ddr4-2400-pc4-19200-sodimm-2rx8-laptop-memory-ram) | 1 | $86 |
| Lenovo Radeon GPU | 1 | $46 |
| [MSI MPG A650GF (650W PSU)](https://www.msi.com/Power-Supply/MPG-A650GF) | 1 | $117 |
| [WD Red SN700 500GB NVMe SSD](https://www.westerndigital.com/products/internal-drives/wd-red-sn700-nvme-ssd) | 1 | $70 |
| [Supermicro SNK-P0048P CPU Heatsink](https://store.supermicro.com/us_en/2u-passive-cpu-cooler-snk-p0048p.html) | 1 | $17 |
| **Post-Tax Totals** | **12** | **~$1,453** |

:::
::

::section{id="operating-system"}
## The Operating System

Keep in mind that this server was researched throughout 2022 and 2023, with the final build coming together mid-2023. The realistic contenders at this time were [UnRAID](https://unraid.net/), [OpenMediaVault (OMV)](https://www.openmediavault.org/), [Proxmox](https://www.proxmox.com/en/proxmox-virtual-environment/overview) and TrueNAS Legacy/Community Editions. If you couldn't tell by now, I'd pretty quickly decided on the TrueNAS suite.

:::view-only{mode="extended"}
### Why Not UnRAID?

The main reason is that it's not open source. It also doesn't help that it's not free either: at the time of writing this they have 3 *"forever"* licensing tiers, priced $49, $109 and $249. The first tier gets you support for 6 drives with only a year of hardware updates, the second tier unlimited drive count, and the third tier unlimited updates -- more [here](https://account.unraid.net/buy). But UnRAID quickly left my consideration pool.

### Why Not OpenMediaVault?

OMV is lightweight, free & open-source, which was a good start. However it uses traditional RAID (or [*SnapRAID*](https://www.snapraid.it/faq)) under the hood & only supports ZFS in plugin form, which would make it a bit of a fight to set up. This meant no native checksumming, self-healing or snapshots which made it almost on-par with my old Western Digital NAS, but still not as robust. Though this seemed like a solid choice, it was lacking some advanced features and *still* failed to solve the traditional RAID write-hole problem, so there were better options.

### Why Not Proxmox?

Proxmox is a [hypervisor](https://www.redhat.com/en/topics/virtualization/what-is-a-hypervisor) built for running virtual machines and containers, so it's a bit different from the rest. But it's powerful, free, open-source & supports ZFS natively, which makes it the best option so far. However, the main difference is that Proxmox is a *virtualization platform* first, which means I'd essentially be running a *"virtual apartment manager"* for a physical machine and have one or more of its tenants be dedicated to NAS functionality. This means I'd either try installing a NAS operating system as one of those *tenants*, bind the storage to the OS and then let it handle it, or just try installing the sub applications in their own partitions and set up the datasets myself. The benefit is that I'd be able to run more than just one operating system on the hardware simultaneously, allowing them all to share resources, but this choice also adds additional & unnecessary complexity & overhead. This option made more sense for running a number of different Virtual Machines that require fine-grained resource allocation, which was overkill for what I needed. However if I ever wanted to expand to a multi-node homelab with separate compute & storage servers, Proxmox would be a strong candidate on the compute side.
:::

### Why TrueNAS?

It came in two flavors at the time: **TrueNAS Legacy Edition** (based on FreeBSD) and [TrueNAS Community Edition](https://www.truenas.com/truenas-community-edition/) (based on Debian Linux). Both are free, open-source, and built on ZFS from the ground up. This meant file checksumming, snapshots, RAIDZ, and self-healing are all prioritized features rather than afterthoughts. I initially went with TrueNAS Legacy Edition since it was more mature & established at the time, and it worked well for basic file storage & sharing (via protocols like Samba (SMB) or NFS). But it didn't fulfill the *"just works"* requirement, as interfacing with the server required some reasonable network-interfacing knowledge. To bridge this gap, I made [this guide](/thunderbird-guide.pdf){target="_blank"} for my family to follow if they needed to access it (yes, this was necessary). Not ideal, but it was a valid replacement for the Western Digital server, so it *kind of* worked.

After about a year on Legacy Edition, iX Systems (its creator) began making it clear that legacy edition was heading towards end of life, which meant staying on Legacy meant eventually being on unsupported software. Community Edition fortunately became more mature as time went on, making it an optimal replacement candidate since my existing storage pools carried over without issue. Plus, they made the upgrade literally as simple as setting an update target-version and just hitting update. They *did* note that it was irreversible (or at least difficult to roll back), but it *just worked*. Community Edition gave me everything that Legacy had, but also provided the ability to run containerized applications natively, which was the last *critical* piece to the puzzle.
::

::section{id="result"}
## The Result

The system's been working like a charm since the SCALE upgrade. As of May 2026, I've gradually moved over half a Terabyte (600+ GB) to both NextCloud & Immich, and my friend's backed up 200+ GB of their phone's photos. This number's rapidly increasing with time -- I'm taking the migration as an opportunity to be **extremely** organized with all data that ends up on the server, as opposed to just dumping all my media onto it. My goal is that, with enough context, I should be able to pull up anything within 30 seconds.

But after all is said & done, I have seemingly unlimited data storage, accessible via user-friendly applications, securely accessible from anywhere I have internet behind NGINX Proxy Manager, Cloudflared & Authentik. More information on how these are set up can be found in the [Apps I've Installed](#related) section below.

### Was it Worth It?

After committing... how much do you really save? At this point you can probably tell there's **a lot** to consider & verify before committing to a project like this, including (but not limited to) the overall cost & savings, since financial impact is the easiest way to quantify usefulness here. As of December 2026, it looks like the server's drawing around approximately 60kWh per month, which maths-out close to **$9/month** given my electricity rate. This includes using any of the increasing-catalogue of apps that I have on-deck on the server, as well as any occasionally performing intensive tasks like backing up & transcoding photos, which only takes so long. Consider this 20.61GB upload burst to Immich after a concert:

:::inline-image{src="/projects/thunderbird/immich_working_power_draw_graph.jpg" alt="Power draw graph during Immich workload" caption="Power draw while Immich processes media" width="100%"}
:::

The power draw spiked during upload and dipped during transcoding. But this should be taken relatively: everyone's setup's a little different, so results ~~may~~ will vary. For example, my Immich application is set up to only use 1/3 of the available CPU power since I passively cool the system, so I could definitely run the system **much** quicker if I just got an active CPU cooler, which in-turn may also mean a higher peak power draw.

:::view-only{mode="extended"}
With time, this server has grown into more than just a mass-storage device -- it now simultaneously runs things like:

- [PiHole](https://pi-hole.net) -- A lightweight & efficient [DNS Server](https://www.ionos.com/digitalguide/server/know-how/name-resolution-online-what-is-a-dns-server) with an adblocking-first approach. Any devices that access the internet using my home network have ads blocked automatically.
- [Tailscale](https://tailscale.com) -- A zero-configuration mesh VPN that creates a secure private network between all of my devices. I can actually configure the network's settings such that any devices connected to it send their traffic through PiHole, which can expand that *network-based adblocking* to also work *outside* of my home network.
- [Vikunja](https://vikunja.io/) -- A kanban-style project management board that lets me better track, organize & share project progress.

And these ar just 3 of the 15+ I've already installed on the server. More information on how each of these are set up/configured can be found in the [Apps I've Installed](#related) section. There are plenty of other apps that the community enjoy setting up, such as the **"-arr"** stack, which is a suite of apps that automate the downloading, organizing, and monitoring of media (movies, TV shows, music, etc). I've considered onboarding to those - and don't get me wrong, they seem pretty cool - but they only seem reasonable to use in cases that may introduce legal implications, which I'd rather avoid.
:::

Ultimately unless you're a data-hoarder, someone willing to DIY absoluetly anything, willing to dedicate time into learning how most of this stuff works and/or willing to fix stuff when it fails, then this option may not be for you. If you're someone with less than 1 TB of files or media to store, and if you don't need to store anything other than files and media, then this option isn't realistic for you. If you're someone who needs to store >2 TB or more, but you don't fall into any of that first sentence, then a pre-built system might make more sense for you. But everyone's got a hobby & this one's now mine, so it's well worth it in my eyes.
::

::section{id="future"}
## The Future Plans

### Short-Term Plans

I plan on adding some extra redundancy to the system. Most might think my RAIDZ1 configuration is good enough, and that having a setup where one drive can fail with zero data loss is good enough -- I too made that assumption. But it's way harder to protect against *unexpected* issues given this setup, such as a natural disaster destroying the property the server's stored in, or someone breaking in & physically stealing the hardware. Many mention the [3-2-1 Rule](https://www.veeam.com/blog/321-backup-rule.html), preaching that the rule of thumb is to maintain three copies of your data across two different types of media for storage, with (*at least*) one copy off-site. Many self-hosters seem to follow this precedent, and at the end of the day it comes down to whatever works for everyone. My understanding of this rule is basically have a master node that handles 100% of traffic, a slave node that pretty much absorbs new data from the master node (and potentially on stand-by for cutover in the event of an outage), and occasional backups to a cloud provider. My plan is to have this server as my master node with a daily backup job to [AWS Glacier](https://aws.amazon.com/s3/storage-classes/glacier). My second node... is a long-term plan, outlined in the long-term section below.

I've got a couple of other smaller short-term plans, like automating service outage detection across all interfaces -- I want to know things like when an individual container becomes unavailable or unhealthy. I plan on adding a public uptime dashboard, something like the [Atlassian Statuspage](https://www.atlassian.com/software/statuspage) (which is a popular status/uptime dashboard used by many major services). It's definitely going to feel weird being on-call 24/7 for my own personal project though...

### Long-Term Plans

I've got big **long-term** homelab plans. Now that this *proof of concept* machine seems to work better than I could've ever expected, I plan on building another node to take over as the primary one once I move into my own home, a node which I anticipate to be a **serious** powerhouse. Assuming [RAMageddon](https://www.escudodigital.com/en/latest-reports/rammageddon-ai-unleashing-global-chip-crisis.html) or other similar shortages calm down by then, I plan to build a mega-server with high-volume SSD storage for insanely fast reads & writes, a powerful GPU & a *lot* of RAM for containerization & large language model self-hosting (once large language model quantization & training practices become more-mature), and a CPU that can handle all of those. I want this theoretical node to act as the backbone of a smart household: housing the hardware that runs automations, network-boots various lightweight machines around the house, acts as a centralized backup target for phones and computers, acts as a gaming server or cache (pr even a high-power game streaming setup to various rooms in the house), **on top of** everything else that Thunderbird is already doing today.

Once I add this second node, I actually plan to completely shut down the AWS Glacier setup as I feel two nodes with either their own individual redundancies or availability [SLAs](https://aws.amazon.com/what-is/service-level-agreement) is good enough. I feel like it'd be an even cooler accomplishment to set up automatic rollover from a master node to a slave node in the event of an outage -- I haven't researched that at all yet but surely it's possible...
::

::section{id="findings-and-takeaways"}
## The Findings & Takeaways

### Sourced Parts

Everything about the storge I picked ~~could~~ should have been **very** different. I would've likely saved a third (or more) of the overall build cost if I got 4-6TB drives instead of 10TB, and if I *really* data-hoarded hard enough to need more space, I could've just expanded horizontally (add more drives to the machine) or vertically (replace all drives I have with larger versions and [resilver](https://www.blocksandfiles.com/disk/2022/06/20/resilvering/1591282) them). But realistically both of those options just become incurred cost later down the line, so to each their own. Also as a side note, the NVMe boot drive I picked could've *definitely* been smaller. I think I was just being reckless by picking an overly-large boot drive since it was less than $100, but if I were really trying to stick to a tight budget I'd've picked something smaller.

Choosing the right power supply is *critical* as power consumption is *realistically* the only recurring cost from this setup. Budgeting some extra money into a power supply with a better power efficiency rating could potenitally pay for itself over-time. Most people generally use the ratings as an indicator of the quality of the components being used, and higher quality components tend to be more power efficient & in-turn are less likely to fail. This means either saving by the power supply consuming less overall power to perform the same task(s), or even something as drastic as a PSU being less likely to completely fail on you with time.

Some smaller realizations: I should probably be using an *active* CPU cooler. Also since this server wasn't meant to also do machine-learning tasks or host a LLM, I didn't really need a GPU from the start, so I should've sourced a motherboard that supports integrated graphics. It's only useful when setting up the system for the first time & when collecting useful information from the display output, like when troubleshooting.

### Upload Speed Matters. A Lot.

Upload speed can really make or break your offsite NAS experience. When I first built the NAS into the 2U case, it lived in a location that only had hybrid fiber-coaxial (HFC) networking transmission infrastructure, seemingly fed by upstream servers with [DOCSIS 3.0](https://en.wikipedia.org/wiki/DOCSIS). The download speed options were great: plans with speeds of 300Mbps, 600Mbps and 1Gbps options, but each option had apalling upload speeds: 10 Mbps, 24Mbps and 40 Mbps. It's especially a bummer when you have no better Internet Service Provider (ISP) options. It actually got so unbearable that I needed to relocate the server to a completely different location with a minimum of 300 Mbps networking speeds (symmetrical). This was probably the greatest decision I've made throughout the server's lifecycle.
::
