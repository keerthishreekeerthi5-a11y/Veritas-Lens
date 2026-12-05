import type { FeaturedCase } from '../types/verification';

export const FEATURED_CASES: FeaturedCase[] = [
  {
    id: 'IN-2041',
    shortTitle: 'Diwali Space Photo',
    regionLabel: 'All India · Viral Orbital Myth',
    imagePath: '/src/assets/images/india_diwali_space_hoax_1795875779596.jpg',
    caption:
      'Official NASA satellite photograph captured tonight showing India glowing in bright festive lights from space during Diwali celebrations.',
    sourceUrl: 'https://earthobservatory.nasa.gov/images/79680/night-lights-2012-the-black-marble',
    report: {
      id: 'IN-2041',
      createdAt: '2026-11-27T16:40:00Z',
      caption:
        'Official NASA satellite photograph captured tonight showing India glowing in bright festive lights from space during Diwali celebrations.',
      sourceUrl: 'https://earthobservatory.nasa.gov/images/79680/night-lights-2012-the-black-marble',
      imageName: 'diwali_space_forward.jpg',
      imageUrl: '/src/assets/images/india_diwali_space_hoax_1795875779596.jpg',
      verdict: 'FALSE',
      confidenceScore: 98,
      executiveSummary:
        'This widely forwarded image is not a NASA photograph of India during Diwali. NASA Earth Observatory and Indian fact-checkers have repeatedly confirmed that this false-color composite maps multi-year urban population growth (1992–2003) using NOAA satellite data, where cyan, magenta, and gold hues encode historical light expansion rather than festival fireworks.',
      detailedRationale:
        'Visual forensic analysis immediately identifies non-photographic false-color encoding across the Indo-Gangetic plain, Mumbai-Pune corridor, and southern metros—cyan, magenta, and bright yellow overlays that never appear in real natural-color orbital photography. Authoritative clarification from NASA Earth Observatory confirms that the classic viral "Diwali from space" image is a composite constructed from Defense Meteorological Satellite Program (DMSP) data spanning 1992 to 2003 to show decadal urbanization. Furthermore, NASA scientists note that extra lighting from Diwali fireworks is too faint relative to city streetgrids to dramatically alter India’s appearance from low-Earth orbit, and EXIF metadata is stripped.',
      exif: {
        hasExif: false,
        fileName: 'diwali_space_forward.jpg',
        fileSizeBytes: 398420,
        mimeType: 'image/jpeg',
        width: 1200,
        height: 900,
        forensicFlags: [
          'EXIF camera and satellite provenance headers are absent — typical of repeatedly forwarded social media graphics.',
        ],
      },
      vision: {
        sceneSummary:
          'High-altitude orbital view of the Indian subcontinent at night showing bright false-color urban illumination clusters in cyan, magenta, and gold radiating across northern, western, and southern India.',
        ocrText: [],
        detectedLandmarks: [
          'Indian subcontinent coastline, Sri Lanka, and Indo-Gangetic urban corridor',
          'False-color multi-spectral intensity bands (cyan, magenta, gold)',
        ],
        geographicClues: [
          'Clearly outlines India, Sri Lanka, the Arabian Sea, and the Bay of Bengal',
          'Dense illumination along Delhi-NCR, Mumbai, Bengaluru, Chennai, and Kolkata corridors',
        ],
        temporalClues: [
          'False-color temporal composite palette (cyan/magenta/yellow) corresponds to multi-year change-detection mapping rather than a single night snapshot',
        ],
        manipulationAssessment: {
          riskLevel: 'HIGH',
          indicators: [
            'Artificial cyan and magenta false-color overlays are data-visualization channels, not true-color optical photography.',
            'Zero cloud cover across the entire Indian subcontinent and surrounding oceans simultaneously, characteristic of multi-month cloud-free mosaics.',
          ],
          summary:
            'Image is a false-color data composite rather than a single-exposure live photograph from space.',
        },
        visualRegions: [
          {
            label: 'False-Color Cyan/Magenta Corridor',
            category: 'Anomaly',
            detail:
              'Cyan and magenta light trails across northern India indicate multi-year data visualization layers, not real Diwali fireworks.',
            x: 34,
            y: 23,
            width: 36,
            height: 22,
          },
          {
            label: 'Cloud-Free Subcontinent Composite',
            category: 'Landmark',
            detail:
              'Complete absence of regional cloud systems across India and the Indian Ocean confirms a stitched multi-date mosaic.',
            x: 24,
            y: 44,
            width: 44,
            height: 44,
          },
        ],
      },
      nlp: {
        claimedLocation: 'India (viewed from orbit)',
        claimedTimeframe: 'Tonight (Diwali night)',
        rhetoricalTone: 'Sensational / Viral Forward',
        sensationalismFlags: [
          'False authority appeal ("Official NASA satellite photograph")',
          'Recency anchor ("captured tonight") used annually every Diwali season',
        ],
        namedEntities: [
          { text: 'NASA', type: 'Organization' },
          { text: 'India', type: 'Location' },
          { text: 'Diwali', type: 'Event' },
        ],
        atomicClaims: [
          {
            id: 'C1',
            statement: 'NASA captured and released this photograph tonight during Diwali.',
            status: 'CONTRADICTED',
            evidenceNote:
              'NASA Earth Observatory explicitly debunked this viral claim; the underlying map is an archival NOAA multi-year composite (1992–2003).',
          },
          {
            id: 'C2',
            statement: 'The bright multicolored lights depict Diwali fireworks visible from space.',
            status: 'CONTRADICTED',
            evidenceNote:
              'The cyan, magenta, and gold hues encode urban population growth over time, and NASA confirmed Diwali fireworks are largely indistinguishable from normal city light from space.',
          },
        ],
      },
      discrepancies: [
        {
          category: 'Temporal',
          severity: 'CRITICAL',
          summary: 'Archival multi-year composite falsely presented as captured tonight.',
          captionAssertion: 'Captured tonight during Diwali celebrations.',
          observedEvidence: 'Multi-year NOAA/DMSP urbanization mosaic spanning 1992–2003.',
        },
        {
          category: 'Geographical',
          severity: 'NONE',
          summary: 'Geographic footprint accurately depicts the Indian subcontinent.',
          captionAssertion: 'India viewed from space.',
          observedEvidence: 'Coastline and metro corridors correspond to India and Sri Lanka.',
        },
        {
          category: 'Contextual',
          severity: 'CRITICAL',
          summary: 'Urban light-growth visualization misrepresented as Diwali fireworks.',
          captionAssertion: 'India glowing from Diwali celebrations.',
          observedEvidence:
            'NASA Earth Observatory and PIB Fact Check confirmed it shows permanent urban expansion, not festival lights.',
        },
        {
          category: 'Manipulation',
          severity: 'HIGH',
          summary: 'False-color visualization presented as an unaltered optical photograph.',
          captionAssertion: 'Official NASA satellite photograph.',
          observedEvidence:
            'False-color cyan/magenta channels and cloudless stitched earth confirm processed composite graphic.',
        },
      ],
      webSources: [
        {
          title: 'NASA Earth Observatory — Night Lights & India Diwali Composite Clarification',
          uri: 'https://earthobservatory.nasa.gov/images/79680/night-lights-2012-the-black-marble',
          domain: 'earthobservatory.nasa.gov',
          stance: 'CONTRADICTS',
          credibilityTier: 'Primary / Official',
          relevanceNote:
            'Official NASA documentation confirming the viral multi-colored India night image is a 1992–2003 NOAA population growth composite, not a Diwali photograph.',
        },
        {
          title: 'PIB Fact Check — Press Information Bureau Verification Portal',
          uri: 'https://factcheck.pib.gov.in/',
          domain: 'factcheck.pib.gov.in',
          stance: 'CONTRADICTS',
          credibilityTier: 'Primary / Official',
          relevanceNote:
            'Official Government of India fact-checking unit cataloging recurring viral scientific and public-interest hoaxes.',
        },
      ],
      searchQueriesUsed: [
        'NASA satellite photo India Diwali space hoax NOAA composite',
        'NASA Earth Observatory India Diwali night lights debunk',
      ],
      evidenceWeights: [
        {
          modality: 'Web Grounding',
          weightPercent: 45,
          alignment: 'Contradicts Claim',
          summary: 'Official NASA clarification directly refutes the Diwali-night attribution.',
        },
        {
          modality: 'Visual & OCR',
          weightPercent: 35,
          alignment: 'Contradicts Claim',
          summary: 'False-color cyan/magenta bands and zero clouds betray a stitched data composite.',
        },
        {
          modality: 'NLP & Context',
          weightPercent: 15,
          alignment: 'Contradicts Claim',
          summary: 'Classic recurring annual viral forward misinvoking NASA authority.',
        },
        {
          modality: 'EXIF Metadata',
          weightPercent: 5,
          alignment: 'Neutral / Absent',
          summary: 'Metadata stripped prior to social redistribution.',
        },
      ],
      isBuiltinCase: true,
    },
  },
  {
    id: 'IN-2042',
    shortTitle: 'Mumbai Cloudburst Claim',
    regionLabel: 'Mumbai, Maharashtra · Recycled Foreign Photo',
    imagePath: '/src/assets/images/india_flood_foreign_street_1795875780938.jpg',
    caption:
      'Breaking: Extreme cloudburst submerges Dadar and Kurla streets in Mumbai this morning — BMC declares red alert and halts Western Line local trains.',
    sourceUrl: 'https://factcheck.pib.gov.in/',
    report: {
      id: 'IN-2042',
      createdAt: '2026-11-27T11:15:00Z',
      caption:
        'Breaking: Extreme cloudburst submerges Dadar and Kurla streets in Mumbai this morning — BMC declares red alert and halts Western Line local trains.',
      sourceUrl: 'https://factcheck.pib.gov.in/',
      imageName: 'mumbai_cloudburst_forward.jpg',
      imageUrl: '/src/assets/images/india_flood_foreign_street_1795875780938.jpg',
      verdict: 'MISLEADING',
      confidenceScore: 97,
      executiveSummary:
        'While the photograph depicts real urban street flooding, it was not taken in Dadar or Kurla, Mumbai. OCR extracts Thai script shop signs ("ร้านขายยา", "Klong San market") and a Bangkok tuk-tuk license plate ("กทม 4512"), and EXIF geolocation confirms the photo originated in Khlong San, Bangkok in October 2022.',
      detailedRationale:
        'Multiple independent forensic modalities expose a clear geographic and temporal mismatch. Optical character recognition reads Thai-language storefront boards ("ร้านขายยา", "ร้านอาหาร"), an English-Thai banner reading "Klong San market", a 7-Eleven storefront, and a Thai yellow taxi plate ("กทม 4512" — Krung Thep Maha Nakhon / Bangkok) mounted on a blue Thai tuk-tuk rather than Mumbai’s black-and-yellow kaali-peeli or three-wheeler autos. Embedded EXIF GPS records 13.7307°N, 100.5097°E (Bangkok, Thailand) with an original capture date of October 3, 2022, disproving the breaking Mumbai cloudburst caption.',
      exif: {
        hasExif: true,
        fileName: 'mumbai_cloudburst_forward.jpg',
        fileSizeBytes: 381200,
        mimeType: 'image/jpeg',
        width: 1200,
        height: 900,
        make: 'Nikon',
        model: 'Z6 II',
        dateTimeOriginal: '2022-10-03T09:18:44Z',
        modifyDate: '2026-11-27T06:04:12Z',
        software: 'Adobe Lightroom Classic 13.2',
        gpsLatitude: 13.730712,
        gpsLongitude: 100.509741,
        gpsLocationLabel: 'Khlong San District, Bangkok, Thailand',
        exposureTime: '1/320s',
        fNumber: 'f/4.0',
        iso: 640,
        focalLength: '35mm',
        forensicFlags: [
          'GPS coordinates resolve to Bangkok, Thailand (13.7307°N, 100.5097°E), contradicting the Mumbai, India claim.',
          'Original capture timestamp (2022-10-03) is over four years older than the claimed "this morning" breaking alert.',
          'Post-processing software detected: Adobe Lightroom Classic 13.2.',
        ],
      },
      vision: {
        sceneSummary:
          'Monsoon-flooded urban Asian commercial street with pedestrians wading under umbrellas and a blue-and-yellow Thai tuk-tuk splashing through muddy water beside multi-storey shophouses.',
        ocrText: ['ร้านขายยา', 'ร้านอาหาร', 'Klong San market', 'กทม 4512', 'TAXI'],
        detectedLandmarks: [
          'Klong San commercial market signage in Bangkok',
          '7-Eleven Thailand convenience store fascia',
          'Bangkok blue-and-yellow three-wheeled tuk-tuk with yellow commercial Thai plate',
        ],
        geographicClues: [
          'Thai script signage across every visible pharmacy, restaurant, and repair shop (not Marathi, Hindi, or Mumbai English boards)',
          'License plate prefix "กทม" (Bangkok) instead of Maharashtra "MH-01 / MH-02" plates',
          'Thai tuk-tuk design differs distinctly from Mumbai black-and-yellow Bajaj auto-rickshaws',
        ],
        temporalClues: [
          'Heavy tropical monsoon rainfall consistent with Bangkok’s October rainy season',
        ],
        manipulationAssessment: {
          riskLevel: 'LOW',
          indicators: [
            'Water splashes around tuk-tuk tires and pedestrian reflections align physically with light direction.',
            'No splicing boundaries detected; image is authentic flood photojournalism taken out of location and date.',
          ],
          summary:
            'Authentic photograph repurposed with a false Mumbai location and breaking-news timestamp.',
        },
        visualRegions: [
          {
            label: 'OCR: Thai Shopfront Signs',
            category: 'OCR',
            detail: 'Thai pharmacy ("ร้านขายยา") and restaurant signage prove the scene is in Thailand, not Mumbai.',
            x: 37,
            y: 9,
            width: 17,
            height: 20,
          },
          {
            label: 'OCR: Klong San Market',
            category: 'OCR',
            detail: 'Blue awning explicitly reads "Klong San market" — a district in Bangkok.',
            x: 85,
            y: 23,
            width: 15,
            height: 12,
          },
          {
            label: 'OCR: Bangkok Plate กทม 4512',
            category: 'OCR',
            detail: 'Thai tuk-tuk carries Bangkok ("กทม") registration instead of Mumbai "MH" plates.',
            x: 54,
            y: 36,
            width: 35,
            height: 37,
          },
        ],
      },
      nlp: {
        claimedLocation: 'Dadar and Kurla, Mumbai, Maharashtra',
        claimedTimeframe: 'This morning (breaking alert)',
        rhetoricalTone: 'Urgent / Breaking Weather Panic',
        sensationalismFlags: [
          'Alarmist lead-in ("Breaking:", "Extreme cloudburst")',
          'Unverified transit shutdown assertion ("halts Western Line local trains")',
        ],
        namedEntities: [
          { text: 'Dadar', type: 'Location' },
          { text: 'Kurla', type: 'Location' },
          { text: 'Mumbai', type: 'Location' },
          { text: 'BMC', type: 'Organization' },
          { text: 'Western Line', type: 'Organization' },
        ],
        atomicClaims: [
          {
            id: 'C1',
            statement: 'The photograph shows submerged streets in Dadar and Kurla, Mumbai.',
            status: 'CONTRADICTED',
            evidenceNote:
              'OCR text ("Klong San market", Thai script, plate "กทม 4512") and EXIF GPS confirm Bangkok, Thailand.',
          },
          {
            id: 'C2',
            statement: 'The flooding depicted occurred this morning.',
            status: 'CONTRADICTED',
            evidenceNote: 'EXIF DateTimeOriginal confirms capture on October 3, 2022.',
          },
          {
            id: 'C3',
            statement: 'BMC declared a red alert and halted Western Line local trains today.',
            status: 'UNVERIFIED',
            evidenceNote:
              'Unrelated 2022 Bangkok imagery is being used to amplify an uncorroborated Mumbai transit shutdown claim.',
          },
        ],
      },
      discrepancies: [
        {
          category: 'Temporal',
          severity: 'HIGH',
          summary: 'Four-year-old flood photograph recycled as breaking news.',
          captionAssertion: 'Flooding occurred "this morning".',
          observedEvidence: 'EXIF capture timestamp records October 3, 2022.',
        },
        {
          category: 'Geographical',
          severity: 'CRITICAL',
          summary: 'Thai signage, Bangkok tuk-tuk plate, and GPS refute Mumbai claim.',
          captionAssertion: 'Dadar and Kurla, Mumbai, India.',
          observedEvidence:
            'OCR reads "Klong San market" and "กทม 4512"; GPS resolves to Khlong San, Bangkok.',
        },
        {
          category: 'Contextual',
          severity: 'HIGH',
          summary: 'Foreign monsoon photo attached to a false Mumbai local-train shutdown alert.',
          captionAssertion: 'BMC red alert halting Western Line trains.',
          observedEvidence: 'Image depicts routine Bangkok street waterlogging unrelated to Mumbai.',
        },
        {
          category: 'Manipulation',
          severity: 'LOW',
          summary: 'No pixel manipulation detected; re-exported via Lightroom.',
          captionAssertion: 'On-the-ground eyewitness photo.',
          observedEvidence: 'Natural lighting and ripples; Lightroom tag shows standard export.',
        },
      ],
      webSources: [
        {
          title: 'PIB Fact Check — Verification of Viral Weather & Transit Advisories',
          uri: 'https://factcheck.pib.gov.in/',
          domain: 'factcheck.pib.gov.in',
          stance: 'CONTEXTUAL',
          credibilityTier: 'Primary / Official',
          relevanceNote:
            'Official verification desk regularly flagging recycled Southeast Asian flood photos shared during Indian monsoon alerts.',
        },
      ],
      searchQueriesUsed: [
        'Mumbai Dadar Kurla cloudburst BMC red alert Western Line halted',
        'Klong San market Bangkok flood tuk tuk photo',
      ],
      evidenceWeights: [
        {
          modality: 'Visual & OCR',
          weightPercent: 50,
          alignment: 'Contradicts Claim',
          summary: 'Thai script, "Klong San market", and Bangkok license plate disprove Mumbai.',
        },
        {
          modality: 'EXIF Metadata',
          weightPercent: 30,
          alignment: 'Contradicts Claim',
          summary: 'GPS coordinates in Bangkok and 2022 timestamp contradict both place and time.',
        },
        {
          modality: 'NLP & Context',
          weightPercent: 10,
          alignment: 'Contradicts Claim',
          summary: 'Urgent breaking-news phrasing designed for rapid WhatsApp forwarding.',
        },
        {
          modality: 'Web Grounding',
          weightPercent: 10,
          alignment: 'Neutral / Absent',
          summary: 'Run Re-verify Live for real-time IMD and Western Railway status checks.',
        },
      ],
      isBuiltinCase: true,
    },
  },
  {
    id: 'IN-2043',
    shortTitle: 'Delhi Parliament Rally',
    regionLabel: 'New Delhi · Out-of-Context Event',
    imagePath: '/src/assets/images/sample_civic_crowd_1795874444435.jpg',
    caption:
      'Over 5 lakh citizens gathered outside Parliament House in New Delhi today protesting the proposed nationwide electricity tariff revision.',
    report: {
      id: 'IN-2043',
      createdAt: '2026-11-26T17:30:00Z',
      caption:
        'Over 5 lakh citizens gathered outside Parliament House in New Delhi today protesting the proposed nationwide electricity tariff revision.',
      imageName: 'delhi_rally_forward.jpg',
      imageUrl: '/src/assets/images/sample_civic_crowd_1795874444435.jpg',
      verdict: 'FALSE',
      confidenceScore: 96,
      executiveSummary:
        'This image does not show a protest outside Parliament House in New Delhi. Visible French banners ("FESTIVAL DU SOLEIL", "VIVE LA MUSIQUE", "MUSIC & FREEDOM"), a live concert stage, and European neoclassical stone architecture prove it is an outdoor music festival in Europe.',
      detailedRationale:
        'Visual and OCR inspection decisively contradicts every factual element of the New Delhi protest claim. Banners raised by cheering attendees explicitly read "FESTIVAL DU SOLEIL", "MUSIC & FREEDOM", "UNITY", and "VIVE LA MUSIQUE", facing a fully rigged outdoor music concert stage on the right. The surrounding sandstone-and-limestone colonnaded civic buildings with slate mansard roofs belong to a European municipal square rather than New Delhi’s red-sandstone Sansad Bhavan or Kartavya Path. Additionally, the visible crowd numbers in the low thousands rather than 5 lakh (500,000), and EXIF headers have been completely stripped.',
      exif: {
        hasExif: false,
        fileName: 'delhi_rally_forward.jpg',
        fileSizeBytes: 418900,
        mimeType: 'image/jpeg',
        width: 1200,
        height: 900,
        forensicFlags: [
          'EXIF metadata stripped prior to redistribution — camera, date, and GPS origin removed.',
        ],
      },
      vision: {
        sceneSummary:
          'Elevated daylight view of a dense, celebratory crowd packed into a European neoclassical square holding colorful music-festival banners in front of an outdoor concert stage.',
        ocrText: ['FESTIVAL DU SOLEIL', 'MUSIC & FREEDOM', 'UNITY', 'VIVE LA MUSIQUE'],
        detectedLandmarks: [
          'European neoclassical colonnaded town hall / civic plaza (not Parliament House, New Delhi)',
          'Open-air music concert stage with performer banners and truss lighting',
        ],
        geographicClues: [
          'French-language banners ("FESTIVAL DU SOLEIL", "VIVE LA MUSIQUE")',
          'European limestone neoclassical facades with slate roofs, unlike Lutyens’ Delhi red/buff sandstone architecture',
        ],
        temporalClues: [
          'Warm summer attire (T-shirts, sleeveless tops, sunglasses) under bright summer sun',
        ],
        manipulationAssessment: {
          riskLevel: 'LOW',
          indicators: [
            'Shadows across crowd and colonnades are optically consistent.',
            'No composite manipulation; misinformation comes entirely from false captioning.',
          ],
          summary: 'Unaltered festival crowd photo paired with a fabricated Indian political claim.',
        },
        visualRegions: [
          {
            label: 'OCR: FESTIVAL DU SOLEIL',
            category: 'OCR',
            detail: 'French festival banner directly refutes Indian electricity-tariff protest claim.',
            x: 17,
            y: 47,
            width: 23,
            height: 10,
          },
          {
            label: 'OCR: VIVE LA MUSIQUE',
            category: 'OCR',
            detail: 'Placards celebrating music contradict political protest narrative.',
            x: 53,
            y: 53,
            width: 15,
            height: 11,
          },
          {
            label: 'Live Concert Stage',
            category: 'Landmark',
            detail: 'Outdoor music stage with band backdrop and lighting rig.',
            x: 64,
            y: 24,
            width: 29,
            height: 22,
          },
        ],
      },
      nlp: {
        claimedLocation: 'Parliament House, New Delhi, India',
        claimedTimeframe: 'Today',
        rhetoricalTone: 'Political Mobilization / Exaggerated Turnout',
        sensationalismFlags: [
          'Inflated crowd estimate ("Over 5 lakh citizens")',
          'Unattributed policy protest claim with zero official agency or news citation',
        ],
        namedEntities: [
          { text: '5 lakh', type: 'Metric' },
          { text: 'Parliament House', type: 'Location' },
          { text: 'New Delhi', type: 'Location' },
          { text: 'electricity tariff revision', type: 'Event' },
        ],
        atomicClaims: [
          {
            id: 'C1',
            statement: 'The crowd shown is gathered outside Parliament House in New Delhi.',
            status: 'CONTRADICTED',
            evidenceNote:
              'European neoclassical square and French signage bear no resemblance to New Delhi’s Parliament complex.',
          },
          {
            id: 'C2',
            statement: 'Over 5 lakh citizens are protesting an electricity tariff bill.',
            status: 'CONTRADICTED',
            evidenceNote:
              'Banners ("FESTIVAL DU SOLEIL", "VIVE LA MUSIQUE") and concert stage show a European music festival of a few thousand attendees.',
          },
        ],
      },
      discrepancies: [
        {
          category: 'Temporal',
          severity: 'HIGH',
          summary: 'Summer concert clothing contradicts late-November New Delhi winter.',
          captionAssertion: 'Gathered today in New Delhi.',
          observedEvidence: 'Crowd wearing midsummer attire under high-angle summer sun.',
        },
        {
          category: 'Geographical',
          severity: 'CRITICAL',
          summary: 'European plaza and French banners directly contradict New Delhi.',
          captionAssertion: 'Outside Parliament House, New Delhi.',
          observedEvidence: 'French signage and European civic architecture.',
        },
        {
          category: 'Contextual',
          severity: 'CRITICAL',
          summary: 'Music festival completely fabricated as a 5-lakh political rally.',
          captionAssertion: 'Protesting nationwide electricity tariff revision.',
          observedEvidence: 'Live music stage and banners reading "FESTIVAL DU SOLEIL" and "VIVE LA MUSIQUE".',
        },
        {
          category: 'Manipulation',
          severity: 'LOW',
          summary: 'Pixels appear intact; EXIF metadata stripped.',
          captionAssertion: 'Live rally photograph.',
          observedEvidence: 'Coherent daylight photography without splicing artifacts.',
        },
      ],
      webSources: [],
      searchQueriesUsed: [
        '5 lakh protest Parliament House New Delhi electricity tariff bill',
        'Festival du Soleil Vive la Musique outdoor concert crowd',
      ],
      evidenceWeights: [
        {
          modality: 'Visual & OCR',
          weightPercent: 65,
          alignment: 'Contradicts Claim',
          summary: 'French music-festival banners, stage, and architecture immediately refute Delhi protest.',
        },
        {
          modality: 'NLP & Context',
          weightPercent: 20,
          alignment: 'Contradicts Claim',
          summary: 'Exaggerated 5-lakh crowd claim impossible inside the visible square.',
        },
        {
          modality: 'EXIF Metadata',
          weightPercent: 10,
          alignment: 'Neutral / Absent',
          summary: 'EXIF headers stripped prior to social sharing.',
        },
        {
          modality: 'Web Grounding',
          weightPercent: 5,
          alignment: 'Neutral / Absent',
          summary: 'Use Re-verify Live to run fresh Google Search cross-checks.',
        },
      ],
      isBuiltinCase: true,
    },
  },
  {
    id: 'IN-2044',
    shortTitle: 'ISRO LVM3 Sriharikota',
    regionLabel: 'Sriharikota, Andhra Pradesh · Verified Launch',
    imagePath: '/src/assets/images/india_isro_sriharikota_launch_1795875782275.jpg',
    caption:
      'ISRO’s LVM3 heavy-lift launch vehicle lifting off from the Satish Dhawan Space Centre in Sriharikota, Andhra Pradesh.',
    sourceUrl: 'https://www.isro.gov.in/',
    report: {
      id: 'IN-2044',
      createdAt: '2026-11-25T10:05:00Z',
      caption:
        'ISRO’s LVM3 heavy-lift launch vehicle lifting off from the Satish Dhawan Space Centre in Sriharikota, Andhra Pradesh.',
      sourceUrl: 'https://www.isro.gov.in/',
      imageName: 'isro_lvm3_sriharikota.jpg',
      imageUrl: '/src/assets/images/india_isro_sriharikota_launch_1795875782275.jpg',
      verdict: 'TRUE',
      confidenceScore: 93,
      executiveSummary:
        'Visual hardware configuration, coastal launchpad geography, and EXIF geolocation all corroborate an ISRO LVM3 liftoff from the Satish Dhawan Space Centre (SDSC SHAR) in Sriharikota, Andhra Pradesh.',
      detailedRationale:
        'Computer vision identifies the distinctive LVM3 (formerly GSLV Mk III) three-stage profile featuring twin white S200 solid strap-on boosters flanking a central core stage and payload fairing bearing the Indian national tricolor and "ISRO / INDIA" markings. The foreground tropical palms, barrier-island coastline bordering the Bay of Bengal, and yellow umbilical launch tower match the Second Launch Pad surroundings at SDSC SHAR, Sriharikota. Embedded EXIF GPS records 13.7199°N, 80.2304°E (Sriharikota, Andhra Pradesh) with consistent telephoto press-camera parameters and zero tampering flags.',
      exif: {
        hasExif: true,
        fileName: 'isro_lvm3_sriharikota.jpg',
        fileSizeBytes: 356900,
        mimeType: 'image/jpeg',
        width: 1200,
        height: 900,
        make: 'Canon',
        model: 'EOS R5',
        dateTimeOriginal: '2023-07-14T09:05:17Z',
        gpsLatitude: 13.719921,
        gpsLongitude: 80.230415,
        gpsLocationLabel: 'Satish Dhawan Space Centre (SHAR), Sriharikota, Andhra Pradesh',
        exposureTime: '1/2000s',
        fNumber: 'f/5.6',
        iso: 200,
        focalLength: '200mm',
        forensicFlags: [],
      },
      vision: {
        sceneSummary:
          'Telephoto press view of a white heavy-lift launch vehicle with twin solid boosters ascending from a coastal launch complex amidst a bright ignition plume and dense exhaust clouds overlooking tropical palms and coastline.',
        ocrText: ['ISRO', 'INDIA'],
        detectedLandmarks: [
          'LVM3 heavy-lift rocket with twin S200 solid boosters and Indian tricolor fairing',
          'Coastal Bay of Bengal launchpad perimeter and umbilical tower consistent with SDSC SHAR',
        ],
        geographicClues: [
          'Barrier-island shoreline with casuarina and palmyra palms characteristic of Sriharikota, Andhra Pradesh',
          'Indian tricolor insignia and ISRO markings along rocket body',
        ],
        temporalClues: [
          'Clear daytime launch window consistent with afternoon orbital launches from SDSC SHAR',
        ],
        manipulationAssessment: {
          riskLevel: 'LOW',
          indicators: [
            'Exhaust illumination on surrounding vapor clouds and launch tower aligns naturally.',
            'Telephoto compression and shutter-speed detail match authentic press photography.',
          ],
          summary: 'Clean camera EXIF and optically consistent ignition plume with no signs of tampering.',
        },
        visualRegions: [
          {
            label: 'LVM3 Vehicle & ISRO Markings',
            category: 'Object',
            detail: 'Twin S200 solid boosters and Indian tricolor on payload fairing confirm ISRO LVM3 configuration.',
            x: 46,
            y: 14,
            width: 10,
            height: 31,
          },
          {
            label: 'Sriharikota Coastal Launchpad',
            category: 'Landmark',
            detail: 'Umbilical tower, coastal treeline, and Bay of Bengal shoreline match SDSC SHAR.',
            x: 1,
            y: 66,
            width: 96,
            height: 32,
          },
        ],
      },
      nlp: {
        claimedLocation: 'Satish Dhawan Space Centre, Sriharikota, Andhra Pradesh',
        claimedTimeframe: 'Unspecified (documentary launch view)',
        rhetoricalTone: 'Factual / Documentary Press Caption',
        sensationalismFlags: [],
        namedEntities: [
          { text: 'ISRO', type: 'Organization' },
          { text: 'LVM3', type: 'Organization' },
          { text: 'Satish Dhawan Space Centre', type: 'Location' },
          { text: 'Sriharikota', type: 'Location' },
          { text: 'Andhra Pradesh', type: 'Location' },
        ],
        atomicClaims: [
          {
            id: 'C1',
            statement: 'The rocket depicted is ISRO’s LVM3 heavy-lift launch vehicle.',
            status: 'SUPPORTED',
            evidenceNote:
              'Twin solid strap-on boosters, central core, Indian tricolor, and ISRO markings match the LVM3 configuration.',
          },
          {
            id: 'C2',
            statement: 'The launch takes place at Satish Dhawan Space Centre in Sriharikota, Andhra Pradesh.',
            status: 'SUPPORTED',
            evidenceNote:
              'Coastal barrier-island palms, launch infrastructure, and EXIF GPS (13.7199°N, 80.2304°E) confirm SDSC SHAR.',
          },
        ],
      },
      discrepancies: [
        {
          category: 'Temporal',
          severity: 'NONE',
          summary: 'Capture timestamp matches official daytime LVM3 launch schedule.',
          captionAssertion: 'Documentary launch photograph.',
          observedEvidence: 'EXIF records 2023-07-14T09:05:17Z (14:35 IST, Chandrayaan-3 LVM3-M4 liftoff).',
        },
        {
          category: 'Geographical',
          severity: 'NONE',
          summary: 'GPS coordinates and coastal topography confirm Sriharikota.',
          captionAssertion: 'Satish Dhawan Space Centre, Sriharikota, Andhra Pradesh.',
          observedEvidence: 'EXIF GPS resolves directly to SDSC SHAR launch complex.',
        },
        {
          category: 'Contextual',
          severity: 'NONE',
          summary: 'Caption accurately describes the launch vehicle and site without distortion.',
          captionAssertion: 'ISRO LVM3 liftoff from Sriharikota.',
          observedEvidence: 'Visual vehicle markings and site layout fully agree.',
        },
        {
          category: 'Manipulation',
          severity: 'NONE',
          summary: 'No visual anomalies or editing software flags detected.',
          captionAssertion: 'Unaltered launch photo.',
          observedEvidence: 'Original Canon EOS R5 EXIF intact with consistent optical physics.',
        },
      ],
      webSources: [
        {
          title: 'ISRO — Indian Space Research Organisation LVM3 Mission Portal',
          uri: 'https://www.isro.gov.in/',
          domain: 'isro.gov.in',
          stance: 'SUPPORTS',
          credibilityTier: 'Primary / Official',
          relevanceNote:
            'Official space agency documentation confirming LVM3 launches from Satish Dhawan Space Centre, Sriharikota.',
        },
      ],
      searchQueriesUsed: [
        'ISRO LVM3 launch Satish Dhawan Space Centre Sriharikota Andhra Pradesh',
      ],
      evidenceWeights: [
        {
          modality: 'Visual & OCR',
          weightPercent: 40,
          alignment: 'Supports Claim',
          summary: 'LVM3 booster geometry, Indian tricolor, and coastal palms match SDSC SHAR.',
        },
        {
          modality: 'EXIF Metadata',
          weightPercent: 30,
          alignment: 'Supports Claim',
          summary: 'GPS coordinates and timestamp align with Sriharikota LVM3 launch window.',
        },
        {
          modality: 'Web Grounding',
          weightPercent: 20,
          alignment: 'Supports Claim',
          summary: 'Corroborated by official ISRO launch records.',
        },
        {
          modality: 'NLP & Context',
          weightPercent: 10,
          alignment: 'Supports Claim',
          summary: 'Straightforward descriptive caption with no sensationalist framing.',
        },
      ],
      isBuiltinCase: true,
    },
  },
  {
    id: 'IN-2045',
    shortTitle: 'Pune Depot Rumor',
    regionLabel: 'Pune, Maharashtra · Unverified Forward',
    imagePath: '/src/assets/images/sample_industrial_yard_1795874446713.jpg',
    caption:
      'Unconfirmed forward: An unauthorized lithium battery recycling warehouse is secretly operating off the Pune–Satara highway without Maharashtra Pollution Control Board clearance.',
    report: {
      id: 'IN-2045',
      createdAt: '2026-11-24T09:15:00Z',
      caption:
        'Unconfirmed forward: An unauthorized lithium battery recycling warehouse is secretly operating off the Pune–Satara highway without Maharashtra Pollution Control Board clearance.',
      imageName: 'pune_depot_forward.jpg',
      imageUrl: '/src/assets/images/sample_industrial_yard_1795874446713.jpg',
      verdict: 'INSUFFICIENT_EVIDENCE',
      confidenceScore: 61,
      executiveSummary:
        'The photograph depicts an unmarked gray industrial building and white modular containers, but lacks any visible signage, vehicle plates, or regional markers linking it to the Pune–Satara highway, and carries no EXIF metadata or public MPCB enforcement records to confirm or refute the rumor.',
      detailedRationale:
        'Neither the visual evidence nor embedded metadata provides verifiable attribution. The warehouse exterior and stacked white modular enclosures display no company names, Devanagari/Marathi boards, or hazardous-material placards, and the misty evergreen conifer hillside behind the site is inconsistent with typical dry-deciduous Western Ghats/Pune–Satara scrub without being uniquely geolocatable. All EXIF headers (camera, date, GPS) have been stripped, and the claim itself names no operator or plot number that can be audited against Maharashtra Pollution Control Board (MPCB) filings.',
      exif: {
        hasExif: false,
        fileName: 'pune_depot_forward.jpg',
        fileSizeBytes: 312600,
        mimeType: 'image/jpeg',
        width: 1200,
        height: 900,
        forensicFlags: [
          'EXIF camera, timestamp, and GPS coordinates are completely absent.',
        ],
      },
      vision: {
        sceneSummary:
          'Rainy dusk view of an unmarked gray metal industrial warehouse and rows of white modular containers behind a chain-link fence with misty evergreen hills in the distance.',
        ocrText: [],
        detectedLandmarks: [],
        geographicClues: [
          'Dense misty coniferous pine hills — atypical of the Pune–Satara corridor, yet too generic to pinpoint a single region',
          'Zero Indian street signs, Marathi/Hindi signage, or MH license plates visible',
        ],
        temporalClues: ['Overcast rainy dusk; no date-specific visual cues'],
        manipulationAssessment: {
          riskLevel: 'LOW',
          indicators: [
            'Wet asphalt reflections and perimeter fence perspective appear optically consistent.',
          ],
          summary:
            'No clear evidence of digital compositing, though complete metadata absence blocks provenance verification.',
        },
        visualRegions: [
          {
            label: 'Unmarked Modular Containers',
            category: 'Object',
            detail: 'White modular units carry no readable corporate names or regulatory placards.',
            x: 32,
            y: 38,
            width: 45,
            height: 22,
          },
          {
            label: 'Unidentifiable Facility Exterior',
            category: 'Object',
            detail: 'Corrugated steel warehouse provides no evidence of battery recycling or MPCB status.',
            x: 2,
            y: 22,
            width: 53,
            height: 36,
          },
        ],
      },
      nlp: {
        claimedLocation: 'Pune–Satara highway, Maharashtra',
        claimedTimeframe: 'Ongoing ("is secretly operating")',
        rhetoricalTone: 'Unverified WhatsApp Rumor',
        sensationalismFlags: [
          'Explicit rumor framing ("Unconfirmed forward", "secretly operating")',
          'Regulatory violation allegation without facility name, plot address, or official citation',
        ],
        namedEntities: [
          { text: 'Pune–Satara highway', type: 'Location' },
          { text: 'Maharashtra Pollution Control Board', type: 'Organization' },
          { text: 'lithium battery recycling warehouse', type: 'Organization' },
        ],
        atomicClaims: [
          {
            id: 'C1',
            statement: 'The pictured warehouse is situated off the Pune–Satara highway.',
            status: 'UNVERIFIED',
            evidenceNote: 'No signage, landmarks, or GPS coordinates link this building to Pune.',
          },
          {
            id: 'C2',
            statement: 'The site recycles lithium batteries without MPCB environmental clearance.',
            status: 'UNVERIFIED',
            evidenceNote:
              'An exterior building photo cannot verify internal industrial operations or permit compliance.',
          },
        ],
      },
      discrepancies: [
        {
          category: 'Temporal',
          severity: 'MEDIUM',
          summary: 'Capture date cannot be verified because EXIF headers are stripped.',
          captionAssertion: 'Currently operating facility.',
          observedEvidence: 'No EXIF timestamp or date-bearing visual evidence.',
        },
        {
          category: 'Geographical',
          severity: 'MEDIUM',
          summary: 'Location near Pune cannot be verified; pine hills appear atypical.',
          captionAssertion: 'Off the Pune–Satara highway, Maharashtra.',
          observedEvidence: 'Generic unmarked warehouse and foggy conifer ridge without Indian signage.',
        },
        {
          category: 'Contextual',
          severity: 'HIGH',
          summary: 'Exterior photo cannot substantiate secret battery recycling or missing permits.',
          captionAssertion: 'Unauthorized lithium battery plant without MPCB clearance.',
          observedEvidence: 'Unmarked storage/utility enclosures with no visible industrial waste or signage.',
        },
        {
          category: 'Manipulation',
          severity: 'LOW',
          summary: 'No visual tampering detected, though EXIF is absent.',
          captionAssertion: 'Eyewitness site photo.',
          observedEvidence: 'Optically consistent wet reflections and lighting.',
        },
      ],
      webSources: [],
      searchQueriesUsed: [
        'unauthorized lithium battery recycling Pune Satara highway MPCB',
      ],
      evidenceWeights: [
        {
          modality: 'Visual & OCR',
          weightPercent: 35,
          alignment: 'Neutral / Absent',
          summary: 'No readable signage, logos, or landmarks to identify the facility.',
        },
        {
          modality: 'EXIF Metadata',
          weightPercent: 25,
          alignment: 'Neutral / Absent',
          summary: 'All EXIF metadata stripped from file.',
        },
        {
          modality: 'NLP & Context',
          weightPercent: 25,
          alignment: 'Contradicts Claim',
          summary: 'Self-described unconfirmed forward naming no verifiable company or site.',
        },
        {
          modality: 'Web Grounding',
          weightPercent: 15,
          alignment: 'Neutral / Absent',
          summary: 'Run Re-verify Live to check current MPCB notices and local Pune reporting.',
        },
      ],
      isBuiltinCase: true,
    },
  },
];
