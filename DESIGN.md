---
name: "LOOK aɪ"
description: "A monochrome fashion gallery and personal styling studio."
colors:
  ink: "#171717"
  muted: "#606060"
  paper: "#f7f7f7"
  white: "#fff"
  line: "#dcdcdc"
  studio-surface: "#ececec"
  product-surface: "#ededee"
  profile-surface: "#e5e5e7"
  primary-hover: "#333"
  secondary-line: "#bdbdbd"
  focus: "#4b65b2"
  destructive: "#923a30"
typography:
  display:
    fontFamily: "Noto Sans KR, Arial, sans-serif"
    fontSize: "clamp(32px,3vw,48px)"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Noto Sans KR, Arial, sans-serif"
    fontSize: "36px"
    fontWeight: 500
    lineHeight: 1.18
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Noto Sans KR, Arial, sans-serif"
    fontSize: "23px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "-0.03em"
  body:
    fontFamily: "Noto Sans KR, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  product-name:
    fontFamily: "Noto Sans KR, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Noto Sans KR, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  square: "0"
  filter-pill: "24px"
  campaign-pill: "30px"
spacing:
  tight: "8px"
  control: "12px"
  content: "18px"
  group: "24px"
  section: "40px"
  gutter: "4vw"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.square}"
    padding: "12px 18px"
    height: "43px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "12px 18px"
  button-campaign:
    backgroundColor: "#0002"
    textColor: "{colors.white}"
    rounded: "{rounded.campaign-pill}"
    padding: "11px 25px"
    height: "46px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "9px 13px"
  chip-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
  filter-chip:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.filter-pill}"
    padding: "11px 14px"
    height: "40px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.square}"
    padding: "11px 12px"
  navigation:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    padding: "0 4vw"
    height: "88px"
  product-card:
    backgroundColor: "{colors.product-surface}"
    rounded: "{rounded.square}"
    padding: "20px"
---

# Design System: LOOK aɪ

## Overview

**Creative North Star: "The Personal Fashion Gallery"**

LOOK aɪ gives personal styling the quiet confidence of a fashion gallery. Large photographs and open product plates carry the visual interest. Monochrome controls, a centered geometric wordmark, fine rules and generous space make the working studio feel continuous with its editorial entrance.

The system is restrained rather than ornamental. Korean typography stays direct and readable; selected controls become solid ink. Campaign photographs and generated outfit examples have visible disclosures, while catalogue imagery remains a factual view of the goods. The original LOOK aɪ identity is preserved in a single inherited foreground color.

**Key Characteristics:**
- Monochrome chrome around expressive fashion imagery.
- Centered original wordmark and quiet navigation.
- Open, square image plates with captions outside the image.
- Solid ink selection and fine neutral dividers.
- Distinctly disclosed campaign and AI imagery.

## Colors

The interface uses near-black, white and closely spaced cool neutrals; photography supplies most of the chromatic variation.

### Primary
- **Ink** (`ink`): primary text, the wordmark, selected controls and primary actions.
- **Primary Hover** (`primary-hover`): a small tonal shift on primary buttons.

### Neutral
- **Paper** (`paper`): the continuous app canvas.
- **White** (`white`): input fields, dialogs, the opaque header and reversed text over ink or campaign imagery.
- **Muted** (`muted`): supporting explanations and secondary information.
- **Line** (`line`): section boundaries and default control borders.
- **Studio Surface** (`studio-surface`): weather, styling canvas and filter launch panels.
- **Product Surface** (`product-surface`): open catalogue image plates.
- **Profile Surface** (`profile-surface`): model and saved-look image stages.
- **Secondary Line** (`secondary-line`): secondary action boundaries.

Focus uses the dedicated blue `focus` token. Removal actions use `destructive`; these functional exceptions are not brand accents. Product color swatches retain their actual hues.

**The Image Color Rule.** Let photographs and product swatches carry color; keep ordinary app chrome monochrome.

## Typography

**Display Font:** Noto Sans KR, with Arial and sans-serif fallbacks.
**Body Font:** the same stack; no separate display or monospace face is established by this redesign.

The type hierarchy relies on size, medium weight and slightly tightened headings. Body and product text stay regular. There is no modular scale: the frontmatter records observed recurring roles, rather than inventing a ratio.

### Hierarchy
- **Display:** the responsive campaign heading. Mobile overrides use 35px at the medium breakpoint and 32px on phones.
- **Headline:** page titles; reduced to 30px at the mobile breakpoint.
- **Title:** editorial and daily styling headings; reduced to 20px on mobile, with the editorial heading reaching 18px on phones.
- **Body:** ordinary controls and supporting text. Campaign supporting copy is slightly larger at 15px.
- **Product name:** regular captions with more open line spacing; reduced to 13px on phones.
- **Label:** secondary metadata and compact controls. Product availability reaches 11px on phones; keep essential action labels larger.

**The Quiet Hierarchy Rule.** Establish hierarchy through scale and spacing before adding weight; reserve strong weight for a small number of actions and selected states.

## Layout

The canvas is fluid with no desktop max-width. Its default side gutter is the frontmatter `gutter`; it becomes 5vw at widths at or below 800px and at or above 1800px. Full-bleed imagery can extend across these gutters, while tools and catalogue content align to them.

The fixed desktop header is a balanced three-column grid with the wordmark in the center. Its height becomes 72px on mobile. Ordinary views clear it with top padding (128px desktop, 102px mobile); the campaign is allowed beneath the transparent header. The wordmark scales from 190px through 155px and 145px to 132px on phones.

Catalogue plates use four columns, three at or below 1100px, and two at or below 800px. Their standard gap is 18px horizontally with 38px between rows; mobile gaps become 13px and 28px. Product imagery uses a 4:5 plate and `object-fit: contain`. Model and saved-look grids use three columns, becoming two at 1100px; captions remain below their image stages.

The styling workspace pairs a slightly wider canvas with a settings column. The canvas is sticky beneath the header on desktop and flows normally above the settings at 800px and below. Form rows and chip groups wrap within their columns. Editorial images use a two-column pair, with independently scaled image heights at each breakpoint.

Sections are paced by larger outer intervals and tighter content groups: editorial space, a rule before the working studio, and a separated product area. Treat these as component-specific rhythms rather than imposing a single repeated gap everywhere.

## Elevation & Depth

Main-page cards and panels are flat. Tonal image stages, white fields, fine borders and section rules establish separation. Dialogs use an unblurred translucent black backdrop. Existing overlays retain soft ambient shadows; these are overlay treatments, not a reason to lift catalogue cards.

### Shadow Vocabulary
- **Dialog:** `0 25px 100px #1d251d30`, inherited by general dialogs.
- **Filter dialog:** `0 20px 65px #0003`.
- **Toast:** `0 6px 30px #0002`.

**The Flat Gallery Rule.** Keep catalogue, model and saved-look cards flat; use tonal stages and whitespace to separate them.

## Shapes

Square corners define primary and secondary actions, open image plates, form fields, panels and dialogs. Two deliberate pill families remain: campaign outline actions and filter-dialog choices. Compact circular icon actions and color swatches are functional exceptions. This is not a universal ban on rounded forms.

Borders are usually fine neutral strokes. Selection changes the border to ink, fills the control with ink, or underlines navigation. Product plates retain their rectangular silhouette while the photographed object remains fully visible.

## Components

### Buttons

Plain, confident and typographic. Primary actions use ink with white text and square corners; their token height records a minimum, not a fixed constraint. Recommendation and canvas actions have larger contextual minimums (48px and 46px). Secondary actions use a transparent background and a neutral stroke. Disabled buttons reduce opacity and use the disabled cursor.

Campaign buttons are translucent dark outlines with white text and rounded ends. Hover reverses them to white with ink text. Text actions are underlined instead of boxed. Keyboard focus uses a visible outline with separation from the control, switching to white on the campaign.

### Chips

Studio choices are square, lightly outlined and transparent, becoming ink with white text when selected. Filter-dialog chips retain rounded ends and a neutral stroke, becoming ink and white when pressed. The filter dialog's tabs use an underline for the active panel; its apply action stays square and prominent.

### Cards / Containers

Catalogue cards are open compositions: a neutral 4:5 image stage, contained product photograph, then name, price and availability. They have no enclosing card border or shadow. The image stage receives an ink border when selected; a separate pin action carries its own pressed state. Model and saved-look cards use the same open caption logic. Editorial cards use cropped fashion photographs rather than contained product cutouts.

### Inputs / Fields

Text, URL, password and select controls are white, square and outlined with the neutral line. Standard field padding comes from `input`; the catalogue search is a distinct transparent underline field. The budget field is a larger, regular-weight numeral on an underline. Focus is clearly outlined; errors use contextual text, and disabled actions remain visibly disabled.

### Navigation

The original SVG wordmark uses `currentColor`. Navigation labels remain quiet and the active destination is underlined. The header is white over working views; over the campaign it is transparent with white foreground. As the campaign leaves the screen, it changes to dark-on-white (a 250ms color transition).

At 800px and below, the main menu moves into a white dropdown beneath the header, opened by a 44px menu control. Personal destinations use icons with accessible labels. Opening the menu makes the header opaque so navigation remains readable.

### Campaign and image motion

The entrance uses a full-bleed, cover-cropped photograph with restrained dark overlays for legibility. Visible campaign credit and image disclosures stay attached to the image. The campaign scale and crop adapt to the viewport, rather than shrinking the desktop composition wholesale.

Editorial image hover is a slow 1.025 scale over 800ms with `cubic-bezier(.16,1,.3,1)`; product image hover is a smaller, faster 1.045 scale over 350ms. Header, editorial image and campaign button transitions are removed when reduced motion is requested. Content is visible without an entrance animation.

## Do's and Don'ts

### Do:
- **Do** preserve the original LOOK aɪ SVG geometry and let its foreground inherit the header color.
- **Do** keep ordinary chrome monochrome and use functional focus and error colors purposefully.
- **Do** show the whole product inside its image plate and keep useful captions outside the photograph.
- **Do** retain visible disclosure for campaign, sample and generated imagery.
- **Do** carry the same square controls, fine dividers and open cards across working views.
- **Do** preserve keyboard focus, mobile menu labels and explicit user-triggered AI actions.

### Don't:
- **Don't** replace the service identity with another fashion brand's logo or campaign assets.
- **Don't** add shadows or enclosing rounded shells to ordinary gallery cards.
- **Don't** force every control into a pill or remove the deliberate campaign and filter pills.
- **Don't** present editorial inspiration or pre-generated examples as the user's current recommendation.
- **Don't** initiate paid AI generation through navigation, scrolling or filter changes.
