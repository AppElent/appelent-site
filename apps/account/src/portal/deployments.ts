// Do not send a shared Clerk session to an arbitrary Convex project.
// These optional apps only join after their production URL is provisioned.
const deployments = {
  archstudio: 'fortunate-okapi-118',
  satisfactory: 'intent-anteater-262',
} as const

export function approvedUrl(
  app: keyof typeof deployments,
  value: string | undefined,
) {
  const deployment = deployments[app]
  if (
    value === `https://${deployment}.convex.cloud` ||
    value === `https://${deployment}.eu-west-1.convex.cloud`
  )
    return value
  return undefined
}
