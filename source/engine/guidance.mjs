// Review notes are chosen by the reader and never influence evidence.
const notes = {
  delivery: [
    'An unsuccessful page response can stop a visitor from reaching the intended content.',
    'Open the exact page in a signed-out browser and confirm that the intended content loads.',
    'A sign-in page, planned maintenance or an automated traffic filter can change the response.',
  ],
  https: [
    'HTTPS protects the connection between the visitor and the site.',
    'Open the public page in a normal browser and confirm that the final address begins with HTTPS and has no certificate warning.',
    'This check describes the final page. It says nothing about other pages or embedded resources.',
  ],
  types: [
    'Correct content types tell the browser how to handle a file. The nosniff setting asks it to respect that choice.',
    'Ask the site maintainer to confirm the response type and the nosniff setting on the final document.',
    'A hosting platform can set this header independently of the application. Check the public response after deployment.',
  ],
  hsts: [
    'A positive HSTS lifetime tells returning browsers to keep using HTTPS for that host.',
    'Confirm that HTTPS works reliably across the intended scope before changing the lifetime. Review the live header after deployment.',
    'A zero lifetime can be a deliberate rollback. Ask the domain owner before increasing it or including subdomains.',
  ],
  csp: [
    'A content policy tells browsers which sources the page expects to use. A reporting policy alone does not enforce those limits.',
    'Ask the developer to confirm the enforcing header on the published page. Test ordinary user journeys in staging before enforcing a new policy.',
    'A policy may use other directives or an HTML meta element. This check only recognizes selected response header directives.',
  ],
  referrer: [
    'A referrer policy controls how much address information is shared when a visitor follows a link.',
    'Review the final recognized header value with the maintainer and compare it with the privacy needs of the page.',
    'Modern browser defaults may already be sufficient. An absent explicit header alone does not prove a privacy leak.',
  ],
  title: [
    'A clear page title helps people identify the right browser tab and understand the page before reading it.',
    'Compare the browser tab with the initial HTML head. Look for exactly one nonempty title describing the page.',
    'A JavaScript application may set the title after loading. Check the rendered tab as well as the initial HTML.',
  ],
  language: [
    'The declared language helps screen readers choose how to pronounce the page.',
    'Compare the page’s main language with the language tag on the HTML element. For example, en denotes English and si denotes Sinhala.',
    'Some rare or private language tags can be unfamiliar to the locale parser. The app does not infer language from page text.',
  ],
  viewport: [
    'A device-width viewport helps mobile browsers size the page to the available screen.',
    'Open the page on a phone. Look for one viewport declaration with device width and check that text and controls fit.',
    'Multiple templates can add competing viewport declarations. The initial markup alone cannot establish how the final layout looks.',
  ],
  heading: [
    'A clear main heading helps readers understand the purpose of a page and navigate its structure.',
    'Check that the intended main heading is visible and has a meaningful name in the browser accessibility tree.',
    'A script can add a heading after loading. A label reference can also exist without providing a useful name.',
  ],
  images: [
    'Alternative text conveys the purpose of informative images to people who cannot see them. Decorative images should have an empty alt attribute.',
    'For each image, decide whether it conveys information. Describe informative images and give purely decorative images an empty alt attribute.',
    'An empty alt attribute is appropriate for a purely decorative image. A missing attribute is different. For an image that acts as a link, describe the action.',
  ],
  ids: [
    'An ID should identify one element. Duplicate IDs can cause labels or links to point to the wrong control.',
    'Inspect repeated sections of the rendered page. Confirm that each ID is unique and update its references together with it.',
    'Repeated components can reuse an ID by mistake. The initial page may also change during rendering.',
  ],
  references: [
    'An accessible label or description needs a clear connection to the element that provides the text.',
    'Compare each label or description reference with its intended element. Confirm one matching ID and inspect the accessible name in the browser.',
    'Some pages insert descriptions after loading. Check the final rendered page before deciding a reference is broken.',
  ],
  zoom: [
    'Visitors may need to enlarge text or controls. Restrictive viewport settings can make this difficult.',
    'On a phone, try doubling the text size. Confirm that controls, labels and content remain usable.',
    'Browsers can ignore a requested zoom limit. Test on a device even when the initial markup requests a restriction.',
  ],
  readme: [
    'A project overview helps a new contributor find setup instructions and understand what success looks like.',
    'Open the default branch in GitHub. Check whether the overview gives prerequisites, setup steps and an expected first result.',
    'An external documentation portal can be the main guide. Consider linking it from a short README.',
  ],
  policy: [
    'A reporting guide gives people a private route for sensitive concerns.',
    'Open the public security policy and check that the contact method is current and the supported versions are clear.',
    'An organization-wide policy may already apply even when this repository has no policy file.',
  ],
  automation: [
    'Automated checks help the team notice when a change breaks an expected behavior.',
    'Open a recent change in the project and review the recorded build and test results. Confirm the checks ran on the right revision.',
    'An external continuous integration service may run outside the repository. File presence cannot prove a recent successful build.',
  ],
  updates: [
    'A regular review process helps keep dependency changes manageable and assigns responsibility for them.',
    'Check the project’s recent update requests and confirm who reviews them and how often.',
    'The team may manage updates in a central service or by hand. A missing configuration file does not show whether updates are current.',
  ],
  tests: [
    'Repeatable tests help establish whether a change preserves expected behavior.',
    'Ask the maintainer which tests cover the most important user journeys. Review the latest results and confirm the tested revision.',
    'A custom test layout or a separate test project can be missed by file-name rules.',
  ],
  locks: [
    'A lockfile records selected dependency versions and helps repeat an application build.',
    'Identify the package manager and workspace root. Check that the matching lockfile is tracked on the same branch as its manifest.',
    'Libraries and projects with multiple workspaces can use different lockfile conventions. A root-level check has limited scope.',
  ],
  npm: [
    'A mismatch means that a dependency declaration differs between the project manifest and the root records in its npm lockfile.',
    'Compare the dependency sections in package.json with the root package entry of the lockfile on the same revision. Review any difference with the maintainer.',
    'This comparison uses literal declared ranges. Two different strings may allow the same versions. It does not evaluate installed dependencies.',
  ],
  link: [
    'A matching homepage is one clue that the selected website and repository belong together.',
    'Open the homepage in the GitHub About section. Compare its domain with the intended deployment and confirm the deployed revision separately.',
    'A project can point to a documentation portal while the production app uses another domain. A mismatch can be intentional.',
  ],
};
export const guidance = new Map(
  Object.entries(notes).map(([key, [meaning, verify, context]]) => [key, { meaning, verify, context }]),
);
