export interface RegionLocation {
  name: string;
  lat: number;
  lon: number;
  aliases?: string[];
}

export interface DistrictLocation {
  name: string;
  regions: RegionLocation[];
}

export interface StateLocation {
  name: string;
  districts: DistrictLocation[];
}

export const INDIA_STATES: StateLocation[] = [
  {
    name: 'Kerala',
    districts: [
      {
        name: 'Thrissur',
        regions: [
          {
            name: 'Kaiparambu',
            lat: 10.6085,
            lon: 76.1384,
            aliases: ['kiparmbu', 'kaiparamba', 'kaiparamb', 'kaiparambu thrissur'],
          },
          {
            name: 'Mundur',
            lat: 10.5914,
            lon: 76.159,
            aliases: ['mundoor', 'mundur thrissur', 'mundur 680541'],
          },
          { name: 'Thrissur City', lat: 10.5276, lon: 76.2144, aliases: ['thrissur', 'trichur'] },
          { name: 'Guruvayoor', lat: 10.594, lon: 76.0369, aliases: ['guruvayur'] },
          { name: 'Kunnamkulam', lat: 10.6497, lon: 76.0695 },
          { name: 'Chalakudy', lat: 10.3071, lon: 76.3338 },
          { name: 'Irinjalakuda', lat: 10.3422, lon: 76.2156 },
          { name: 'Kodungallur', lat: 10.2286, lon: 76.1973 },
          { name: 'Wadakkanchery', lat: 10.6634, lon: 76.2452 },
        ],
      },
      {
        name: 'Ernakulam',
        regions: [
          { name: 'Kochi', lat: 9.9312, lon: 76.2673, aliases: ['cochin'] },
          { name: 'Aluva', lat: 10.1004, lon: 76.357 },
          { name: 'Kakkanad', lat: 10.0159, lon: 76.3419 },
          { name: 'Perumbavoor', lat: 10.1076, lon: 76.4737 },
          { name: 'Muvattupuzha', lat: 9.9894, lon: 76.579 },
        ],
      },
      {
        name: 'Thiruvananthapuram',
        regions: [
          { name: 'Thiruvananthapuram', lat: 8.5241, lon: 76.9366, aliases: ['trivandrum'] },
          { name: 'Kazhakkoottam', lat: 8.5679, lon: 76.8732 },
          { name: 'Neyyattinkara', lat: 8.4016, lon: 77.0867 },
          { name: 'Varkala', lat: 8.7379, lon: 76.7163 },
          { name: 'Attingal', lat: 8.698, lon: 76.8152 },
        ],
      },
      {
        name: 'Kozhikode',
        regions: [
          { name: 'Kozhikode', lat: 11.2588, lon: 75.7804, aliases: ['calicut'] },
          { name: 'Vadakara', lat: 11.6085, lon: 75.5917 },
          { name: 'Koyilandy', lat: 11.4418, lon: 75.6974 },
          { name: 'Thamarassery', lat: 11.4146, lon: 75.9367 },
        ],
      },
      {
        name: 'Kollam',
        regions: [
          { name: 'Kollam', lat: 8.8932, lon: 76.6141, aliases: ['quilon'] },
          { name: 'Karunagappally', lat: 9.0548, lon: 76.536 },
          { name: 'Punalur', lat: 9.0172, lon: 76.9255 },
          { name: 'Kottarakkara', lat: 9.0004, lon: 76.7706 },
        ],
      },
      {
        name: 'Pathanamthitta',
        regions: [
          { name: 'Pathanamthitta', lat: 9.2648, lon: 76.787 },
          { name: 'Thiruvalla', lat: 9.3834, lon: 76.574 },
          { name: 'Adoor', lat: 9.1526, lon: 76.7356 },
          { name: 'Ranni', lat: 9.3869, lon: 76.7852 },
        ],
      },
      {
        name: 'Alappuzha',
        regions: [
          { name: 'Alappuzha', lat: 9.4981, lon: 76.3388, aliases: ['alleppey'] },
          { name: 'Cherthala', lat: 9.6838, lon: 76.3361 },
          { name: 'Kayamkulam', lat: 9.1748, lon: 76.5015 },
          { name: 'Chengannur', lat: 9.3156, lon: 76.6122 },
        ],
      },
      {
        name: 'Kottayam',
        regions: [
          { name: 'Kottayam', lat: 9.5916, lon: 76.5222 },
          { name: 'Pala', lat: 9.7132, lon: 76.6824 },
          { name: 'Changanassery', lat: 9.4422, lon: 76.541 },
          { name: 'Vaikom', lat: 9.7484, lon: 76.395 },
        ],
      },
      {
        name: 'Idukki',
        regions: [
          { name: 'Thodupuzha', lat: 9.8959, lon: 76.7184 },
          { name: 'Munnar', lat: 10.0889, lon: 77.0595 },
          { name: 'Kattappana', lat: 9.7549, lon: 77.1157 },
          { name: 'Adimali', lat: 10.014, lon: 76.9535 },
        ],
      },
      {
        name: 'Palakkad',
        regions: [
          { name: 'Palakkad', lat: 10.7867, lon: 76.6548 },
          { name: 'Ottapalam', lat: 10.7717, lon: 76.3772 },
          { name: 'Pattambi', lat: 10.8056, lon: 76.1912 },
          { name: 'Chittur', lat: 10.6996, lon: 76.7376 },
        ],
      },
      {
        name: 'Malappuram',
        regions: [
          { name: 'Malappuram', lat: 11.051, lon: 76.0711 },
          { name: 'Manjeri', lat: 11.1194, lon: 76.1196 },
          { name: 'Tirur', lat: 10.9167, lon: 75.9245 },
          { name: 'Perinthalmanna', lat: 10.976, lon: 76.2254 },
          { name: 'Ponnani', lat: 10.7677, lon: 75.9252 },
        ],
      },
      {
        name: 'Wayanad',
        regions: [
          { name: 'Kalpetta', lat: 11.6103, lon: 76.0828 },
          { name: 'Sulthan Bathery', lat: 11.663, lon: 76.2564 },
          { name: 'Mananthavady', lat: 11.8014, lon: 76.0044 },
        ],
      },
      {
        name: 'Kannur',
        regions: [
          { name: 'Kannur', lat: 11.8745, lon: 75.3704 },
          { name: 'Thalassery', lat: 11.7491, lon: 75.489 },
          { name: 'Payyanur', lat: 12.1045, lon: 75.2055 },
          { name: 'Taliparamba', lat: 12.0439, lon: 75.3578 },
        ],
      },
      {
        name: 'Kasaragod',
        regions: [
          { name: 'Kasaragod', lat: 12.4996, lon: 74.9869 },
          { name: 'Kanhangad', lat: 12.331, lon: 75.0916 },
          { name: 'Nileshwaram', lat: 12.2562, lon: 75.1342 },
        ],
      },
    ],
  },
  {
    name: 'Tamil Nadu',
    districts: [
      {
        name: 'Chennai',
        regions: [
          { name: 'Chennai', lat: 13.0827, lon: 80.2707 },
          { name: 'Tambaram', lat: 12.9249, lon: 80.1 },
        ],
      },
      {
        name: 'Coimbatore',
        regions: [
          { name: 'Coimbatore', lat: 11.0168, lon: 76.9558 },
          { name: 'Pollachi', lat: 10.658, lon: 77.0082 },
        ],
      },
      {
        name: 'Madurai',
        regions: [{ name: 'Madurai', lat: 9.9252, lon: 78.1198 }],
      },
    ],
  },
  {
    name: 'Karnataka',
    districts: [
      {
        name: 'Bengaluru Urban',
        regions: [{ name: 'Bengaluru', lat: 12.9716, lon: 77.5946, aliases: ['bangalore'] }],
      },
      {
        name: 'Mysuru',
        regions: [{ name: 'Mysuru', lat: 12.2958, lon: 76.6394, aliases: ['mysore'] }],
      },
      {
        name: 'Dakshina Kannada',
        regions: [{ name: 'Mangaluru', lat: 12.9141, lon: 74.856, aliases: ['mangalore'] }],
      },
    ],
  },
  {
    name: 'Maharashtra',
    districts: [
      {
        name: 'Mumbai',
        regions: [{ name: 'Mumbai', lat: 19.076, lon: 72.8777 }],
      },
      {
        name: 'Pune',
        regions: [{ name: 'Pune', lat: 18.5204, lon: 73.8567 }],
      },
    ],
  },
  {
    name: 'Delhi',
    districts: [
      {
        name: 'New Delhi',
        regions: [{ name: 'New Delhi', lat: 28.6139, lon: 77.209, aliases: ['delhi'] }],
      },
    ],
  },
];

export const DEFAULT_INDIA_STATE = 'Kerala';
export const DEFAULT_INDIA_DISTRICT = 'Thrissur';
export const DEFAULT_INDIA_REGION = 'Mundur';

export function getIndiaState(stateName: string): StateLocation {
  return INDIA_STATES.find((s) => s.name === stateName) ?? INDIA_STATES[0];
}

export function getDistrictInState(stateName: string, districtName: string): DistrictLocation {
  const st = getIndiaState(stateName);
  return st.districts.find((d) => d.name === districtName) ?? st.districts[0];
}

export function getRegionInDistrict(
  stateName: string,
  districtName: string,
  regionName: string
): RegionLocation {
  const dist = getDistrictInState(stateName, districtName);
  return dist.regions.find((r) => r.name === regionName) ?? dist.regions[0];
}

export interface ResolvedIndianPlace {
  country: 'India';
  state: string;
  district: string;
  region: string;
  lat: number;
  lon: number;
  fullLabel: string;
}

export function resolveKnownIndianPlace(query: string): ResolvedIndianPlace | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  for (const st of INDIA_STATES) {
    for (const dist of st.districts) {
      for (const reg of dist.regions) {
        if (
          reg.name.toLowerCase() === q ||
          (reg.aliases && reg.aliases.some((alias) => alias.toLowerCase() === q))
        ) {
          return {
            country: 'India',
            state: st.name,
            district: dist.name,
            region: reg.name,
            lat: reg.lat,
            lon: reg.lon,
            fullLabel:
              reg.name === dist.name
                ? `${reg.name}, ${st.name}, India`
                : `${reg.name}, ${dist.name}, ${st.name}, India`,
          };
        }
      }
    }
  }
  return null;
}

export function formatIndianLocationLabel(state: string, district: string, region: string): string {
  if (region.toLowerCase() === district.toLowerCase() || region.toLowerCase() === `${district.toLowerCase()} city`) {
    return `${region}, ${state}, India`;
  }
  return `${region}, ${district}, ${state}, India`;
}

export function searchIndianLocations(query: string, limit = 8): ResolvedIndianPlace[] {
  const q = query.trim().toLowerCase();
  const matches: ResolvedIndianPlace[] = [];

  for (const st of INDIA_STATES) {
    for (const dist of st.districts) {
      for (const reg of dist.regions) {
        const hay = [reg.name, dist.name, st.name, ...(reg.aliases ?? [])]
          .join(' ')
          .toLowerCase();
        if (!q || hay.includes(q)) {
          matches.push({
            country: 'India',
            state: st.name,
            district: dist.name,
            region: reg.name,
            lat: reg.lat,
            lon: reg.lon,
            fullLabel: formatIndianLocationLabel(st.name, dist.name, reg.name),
          });
          if (matches.length >= limit) return matches;
        }
      }
    }
  }
  return matches;
}
