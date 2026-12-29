/** Everything on the Work page, in the order it's shown. */
type Item = { title: string; subtitles: string[]; description: string };
type Section = { heading: string; items: Item[] };

export const sections: Section[] = [
  {
    "heading": "Work",
    "items": [
      {
        "title": "Cognition",
        "subtitles": [
          "Member of Technical Staff · January 2026 – Present"
        ],
        "description": "Building Devin, the AI software engineer."
      },
      {
        "title": "Jane Street",
        "subtitles": [
          "Software Engineering Intern · May – August 2024"
        ],
        "description": "Enhanced firm-wide statistical analysis service and built readiness monitoring with rolling updates for internal infrastructure management system."
      },
      {
        "title": "CS 162: Operating Systems",
        "subtitles": [
          "Undergraduate Course Staff 1 · January – May 2024"
        ],
        "description": "Taught 400+ students operating systems concepts through office hours, review sessions, and online discussion."
      },
      {
        "title": "Apple",
        "subtitles": [
          "Hardware Technology Intern · June – August 2023"
        ],
        "description": "Designed and built unified internal platform for wireless simulation data processing and visualization, including a specialized query language."
      }
    ]
  },
  {
    "heading": "Community",
    "items": [
      {
        "title": "Berkeley Math Tournament",
        "subtitles": [
          "Technology Lead · December 2020 – Present",
          "Tournament Director · July – December 2025"
        ],
        "description": "Largest student-run math tournament in the world, reaching 4,000+ high school and middle school students annually."
      },
      {
        "title": "Open Computing Facility",
        "subtitles": [
          "Site Manager · July 2023 – April 2025"
        ],
        "description": "Administered Linux infrastructure serving petabytes of data annually for 80,000+ students and faculty. Architected new bare-metal Kubernetes infrastructure and introduced NixOS-based desktop systems."
      }
    ]
  },
  {
    "heading": "Projects",
    "items": [
      {
        "title": "Pokétwo",
        "subtitles": [
          "Python · Kubernetes · MongoDB · Redis"
        ],
        "description": "Pokémon-themed game chatbot with 5 million users across 1 million communities, backed by a distributed Kubernetes cluster handling 10,000+ requests per second."
      },
      {
        "title": "ContestDojo",
        "subtitles": [
          "TypeScript · React · Next.js · Remix · Firebase"
        ],
        "description": "Online math competition platform with 30,000+ users, hosting competitions for Berkeley Math Tournament and Johns Hopkins Math Tournament."
      }
    ]
  }
];
