# Reviewer access — completion checklist

Keep credentials in the two store consoles and a private password manager, never in this repository.

## Current status — September 18, 2026

Reviewer credentials were subsequently completed in both consoles and both original production releases were submitted for review. Login persistence and promotional Plus were verified on iPhone and Samsung. The older September 17 checklist below records the earlier setup stage; its outstanding console fields are no longer current. See `production-submission-2026-09-17.md` and `followup-release-2026-09-18.md` for the current release record.

Purchase/restore testing requires a separate free account, not this lifetime-Plus reviewer account. Do not revoke the reviewer's entitlement for billing tests. Use the license-test Google account already verified on the Samsung; confirm the store purchase sheet explicitly identifies a test purchase before proceeding. Record activation and restore separately, and verify the same Clerk identity remains associated with the RevenueCat customer. Apple sandbox purchase/restore is also outstanding.

## Verified progress — September 17, 2026

- Production reviewer account exists with a verified email and saved password.
- Clerk's Convex integration is enabled; managed session tokens contain the required `aud: convex` claim. This resolved the physical iPhone's `businesses:create` authentication error.
- The reviewer completed onboarding on the iPhone 11. `Review Demo LLC` exists in production and its owner ID matches the Clerk user linked to RevenueCat.
- RevenueCat's `obligio_plus` promotional entitlement has unlimited duration. The physical iPhone Settings screen displays “Obligio Plus is active”.
- A per-user Device Trust exception is saved for this reviewer account. Android sign-in and fresh-device access remain unverified.
- Apple reviewer username and app-navigation instructions are saved and independently read back through App Store Connect. Its password field is still empty. Google reviewer credentials, functional release tests, and submission are still pending. See `iphone11-device-test-2026-09-17.md` for device findings.

1. Create or identify a dedicated account in the production Clerk application used by Obligio. Use sample business data. Confirm reusable password sign-in, without an inaccessible one-time code or second factor.
2. Sign in to the new build on both platforms. iOS presents Clerk hosted authentication; Android presents Clerk AuthView. Complete onboarding. Verify the RevenueCat customer is identified by the Clerk user ID (the business ownerId).
3. Grant that customer the `obligio_plus` promotional entitlement in the Obligio RevenueCat project. Refresh or relaunch and verify unlimited obligations, document evidence and recurring completion without a store purchase. Verify the same login on another device.
4. Populate Apple and Google review username/password fields. Replace the Google instruction template only after the preceding checks pass. The currently saved Google notes are not evidence of a functioning account.
5. Test account deletion on a separate disposable account, leaving the reviewer account available. Verify reminders, upload/access to evidence, recurrence, purchase and restore, sign-out and account switching.

## Review instructions after verification

Apple: Tap “Sign in to get started”, then enter the supplied credentials in the hosted sign-in page. The sample business is ready to inspect. The dedicated account has Obligio Plus access without a purchase.

Google Play: Tap “Sign in to get started”, then enter the supplied credentials in the sign-in screen. The sample business is ready to inspect. The dedicated account has Obligio Plus access without a purchase.

Add claims about no OTP, no MFA and no location restrictions only after testing those settings. Preserve access throughout review and subsequent updates.

## Dedicated test-address review account — December 16, 2026

Store reviewers were signing in as the owner's own business address. Every sign-in from a
new device made Clerk email a code to that inbox, which the reviewer could not read. A
separate review account now exists so reviewers never touch the owner's account.

- Clerk production user `user_3NXtGIvYcM8GYAheleSdePyCEpf`, email `appreview+clerk_test@example.com`,
  verified, no password. It signs in by email code only. With Clerk test mode on, a `+clerk_test`
  address sends no email and accepts the fixed test code from Clerk's documentation.
- Convex production business `Review Demo LLC` (US, California, food & beverage, company) with four
  upcoming obligations adopted from templates.
- RevenueCat project Obligio: customer created and `obligio_plus` granted for an unlimited duration.

Still to do before the stores use it: confirm test mode is on for the Obligio production instance
(Clerk dashboard → Settings), sign in once on a device to confirm, then switch the username and
instructions in App Store Connect and Play Console to this address. After that, change the old
account's password, because reviewers have seen it.

### 17 December 2026: App Store switched to the review account (1.4.1)

The owner turned on Clerk test mode for the production instance. Clerk's Backend API does not report
that setting, and signing in to the live app with a code was not done from here, so it rests on the
owner's word until a reviewer signs in. App Store Connect version 1.4.1 was created with
`demoAccountName` set to the review address and new review notes: sign in by the hosted page's email
option, enter the value of the Password field as the one-time code, Plus is granted, and the old
"subscription has expired" note is gone. The Password field itself (the fixed Clerk test code) is set
by the owner, not by automation. Then `fastlane ios submit_existing version:1.4.1 build:202611271808`.
Still to do: the same switch in Play Console's App access, and a new password on the old account.
17 Dec, later: the owner set the Password field to the Clerk test code (checked by comparison, not
displayed). iOS 1.4.1 (202611271808) submitted: waiting for review, manual release, phased (read back).
17 Dec, later still: the owner switched Play Console's App access to the review account and code.
Remaining: a new password on the old review account.
17 Dec, last: the owner changed the old review account's password. The switch is complete.
