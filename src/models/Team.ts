// Team TypeScript interface (for type checking only)
// Data is now stored in DynamoDB, not MongoDB

export interface ITimelineEntry {
  id: string
  /** Numeric year, used for ordering. */
  year: number
  /** Text shown on the timeline, e.g. "2018" or "2020 – 2021". Falls back to the year. */
  label?: string
  title: string
  description?: string
  /** Image URLs (S3). */
  photos: string[]
}

export interface ITeam {
  id: string
  name: string
  coverPhoto?: string
  biography: string
  foundedYear: number
  location: string
  isActive: boolean
  timeline?: ITimelineEntry[]
}
