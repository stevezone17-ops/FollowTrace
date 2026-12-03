export type AccountCategory =
  | "unfollower"
  | "not_following_back"
  | "new_follower"
  | "mutual";

export type DateRangeKey = "7d" | "30d" | "90d";

export interface DemoAccount {
  id: string;
  handle: string;
  displayName: string;
  category: AccountCategory;
  snapshotLabel: string;
  note: string;
}

export interface GrowthPoint {
  date: string;
  followers: number;
  following: number;
}

export interface DemoChangeEvent {
  id: string;
  handle: string;
  type: "unfollowed" | "followed";
  date: string;
  detail: string;
}

export interface DemoProfile {
  id: string;
  handle: string;
  displayName: string;
  bio: string;
  lastSnapshot: string;
  metrics: {
    followers: number;
    following: number;
    possibleUnfollowers: number;
    newFollowers: number;
    notFollowingBack: number;
    mutualFollowers: number;
  };
  growth: Record<DateRangeKey, GrowthPoint[]>;
  recentChanges: DemoChangeEvent[];
  accounts: DemoAccount[];
}

export const DEMO_PROFILES: DemoProfile[] = [
  {
    id: "maya-creates",
    handle: "@maya.creates",
    displayName: "Maya Lin",
    bio: "Product designer & weekend ceramics (Fictional Demo Profile)",
    lastSnapshot: "Dec 02, 2026",
    metrics: {
      followers: 4284,
      following: 612,
      possibleUnfollowers: 14,
      newFollowers: 52,
      notFollowingBack: 114,
      mutualFollowers: 498,
    },
    growth: {
      "7d": [
        { date: "Nov 26", followers: 4246, following: 610 },
        { date: "Nov 27", followers: 4251, following: 610 },
        { date: "Nov 28", followers: 4259, following: 611 },
        { date: "Nov 29", followers: 4264, following: 611 },
        { date: "Nov 30", followers: 4271, following: 612 },
        { date: "Dec 01", followers: 4278, following: 612 },
        { date: "Dec 02", followers: 4284, following: 612 },
      ],
      "30d": [
        { date: "Nov 03", followers: 4160, following: 604 },
        { date: "Nov 08", followers: 4185, following: 606 },
        { date: "Nov 13", followers: 4208, following: 608 },
        { date: "Nov 18", followers: 4232, following: 609 },
        { date: "Nov 23", followers: 4250, following: 610 },
        { date: "Nov 28", followers: 4269, following: 611 },
        { date: "Dec 02", followers: 4284, following: 612 },
      ],
      "90d": [
        { date: "Sep 04", followers: 3910, following: 590 },
        { date: "Sep 19", followers: 3985, following: 595 },
        { date: "Oct 04", followers: 4042, following: 598 },
        { date: "Oct 19", followers: 4105, following: 602 },
        { date: "Nov 03", followers: 4160, following: 604 },
        { date: "Nov 18", followers: 4232, following: 609 },
        { date: "Dec 02", followers: 4284, following: 612 },
      ],
    },
    recentChanges: [
      {
        id: "c1",
        handle: "@daniel.k_photo",
        type: "unfollowed",
        date: "Dec 02",
        detail: "Absent in Dec 02 export (present Nov 18)",
      },
      {
        id: "c2",
        handle: "@claire.sketch",
        type: "followed",
        date: "Dec 01",
        detail: "New follower detected in Dec 02 export",
      },
      {
        id: "c3",
        handle: "@studio.atelier",
        type: "unfollowed",
        date: "Nov 29",
        detail: "Absent in Dec 02 export (present Nov 18)",
      },
      {
        id: "c4",
        handle: "@marcus.audio",
        type: "followed",
        date: "Nov 28",
        detail: "New follower detected in Dec 02 export",
      },
    ],
    accounts: [
      {
        id: "a1",
        handle: "@daniel.k_photo",
        displayName: "Daniel Kim",
        category: "unfollower",
        snapshotLabel: "Missing Dec 02",
        note: "Present in Nov 18 export",
      },
      {
        id: "a2",
        handle: "@studio.atelier",
        displayName: "Atelier Goods",
        category: "unfollower",
        snapshotLabel: "Missing Dec 02",
        note: "Present in Nov 18 export",
      },
      {
        id: "a3",
        handle: "@leah_runs",
        displayName: "Leah Morales",
        category: "unfollower",
        snapshotLabel: "Missing Dec 02",
        note: "Present in Nov 18 export",
      },
      {
        id: "a4",
        handle: "@archdigest.daily",
        displayName: "Architectural Daily",
        category: "not_following_back",
        snapshotLabel: "One-way",
        note: "You follow · Does not follow back",
      },
      {
        id: "a5",
        handle: "@samir.builds",
        displayName: "Samir Patel",
        category: "not_following_back",
        snapshotLabel: "One-way",
        note: "You follow · Does not follow back",
      },
      {
        id: "a6",
        handle: "@nordic.type",
        displayName: "Nordic Type Foundry",
        category: "not_following_back",
        snapshotLabel: "One-way",
        note: "You follow · Does not follow back",
      },
      {
        id: "a7",
        handle: "@claire.sketch",
        displayName: "Claire Bennett",
        category: "new_follower",
        snapshotLabel: "New · Dec 02",
        note: "Joined since Nov 18 export",
      },
      {
        id: "a8",
        handle: "@marcus.audio",
        displayName: "Marcus Vance",
        category: "new_follower",
        snapshotLabel: "New · Dec 02",
        note: "Joined since Nov 18 export",
      },
      {
        id: "a9",
        handle: "@hana.ceramics",
        displayName: "Hana Takahashi",
        category: "new_follower",
        snapshotLabel: "New · Dec 02",
        note: "Joined since Nov 18 export",
      },
      {
        id: "a10",
        handle: "@elena.design",
        displayName: "Elena Rostova",
        category: "mutual",
        snapshotLabel: "Mutual",
        note: "Mutual connection since Sep 2026",
      },
      {
        id: "a11",
        handle: "@owen.clay",
        displayName: "Owen Mercer",
        category: "mutual",
        snapshotLabel: "Mutual",
        note: "Mutual connection since Oct 2026",
      },
    ],
  },
  {
    id: "maya-studio",
    handle: "@maya.studio",
    displayName: "Maya Ceramics Studio",
    bio: "Small-batch stoneware & studio notes (Fictional Demo Profile)",
    lastSnapshot: "Dec 02, 2026",
    metrics: {
      followers: 1840,
      following: 295,
      possibleUnfollowers: 4,
      newFollowers: 29,
      notFollowingBack: 41,
      mutualFollowers: 254,
    },
    growth: {
      "7d": [
        { date: "Nov 26", followers: 1816, following: 294 },
        { date: "Nov 27", followers: 1820, following: 294 },
        { date: "Nov 28", followers: 1824, following: 294 },
        { date: "Nov 29", followers: 1829, following: 295 },
        { date: "Nov 30", followers: 1833, following: 295 },
        { date: "Dec 01", followers: 1837, following: 295 },
        { date: "Dec 02", followers: 1840, following: 295 },
      ],
      "30d": [
        { date: "Nov 03", followers: 1765, following: 290 },
        { date: "Nov 08", followers: 1779, following: 291 },
        { date: "Nov 13", followers: 1791, following: 292 },
        { date: "Nov 18", followers: 1806, following: 293 },
        { date: "Nov 23", followers: 1819, following: 294 },
        { date: "Nov 28", followers: 1830, following: 295 },
        { date: "Dec 02", followers: 1840, following: 295 },
      ],
      "90d": [
        { date: "Sep 04", followers: 1620, following: 280 },
        { date: "Sep 19", followers: 1658, following: 282 },
        { date: "Oct 04", followers: 1692, following: 285 },
        { date: "Oct 19", followers: 1730, following: 288 },
        { date: "Nov 03", followers: 1765, following: 290 },
        { date: "Nov 18", followers: 1806, following: 293 },
        { date: "Dec 02", followers: 1840, following: 295 },
      ],
    },
    recentChanges: [
      {
        id: "s1",
        handle: "@kiln.supply",
        type: "followed",
        date: "Dec 01",
        detail: "New follower detected in Dec 02 export",
      },
      {
        id: "s2",
        handle: "@craft.weekly",
        type: "unfollowed",
        date: "Nov 27",
        detail: "Absent in Dec 02 export (present Nov 18)",
      },
    ],
    accounts: [
      {
        id: "sa1",
        handle: "@craft.weekly",
        displayName: "Craft Weekly",
        category: "unfollower",
        snapshotLabel: "Missing Dec 02",
        note: "Present in Nov 18 export",
      },
      {
        id: "sa2",
        handle: "@minimal.home",
        displayName: "Minimal Home Journal",
        category: "not_following_back",
        snapshotLabel: "One-way",
        note: "You follow · Does not follow back",
      },
      {
        id: "sa3",
        handle: "@kiln.supply",
        displayName: "Kiln & Clay Supply",
        category: "new_follower",
        snapshotLabel: "New · Dec 02",
        note: "Joined since Nov 18 export",
      },
      {
        id: "sa4",
        handle: "@tomas.glaze",
        displayName: "Tomas Lindqvist",
        category: "mutual",
        snapshotLabel: "Mutual",
        note: "Mutual connection since Aug 2026",
      },
    ],
  },
];
