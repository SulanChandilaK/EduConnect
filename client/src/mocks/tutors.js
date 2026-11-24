export const SUBJECTS = [
  "Combined Maths",
  "Physics",
  "Chemistry",
  "Biology",
  "ICT",
  "Commerce",
  "Mathematics",
  "Science",
  "English",
];

export const LEVELS = ["GCE O/L", "GCE A/L"];

export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

// Each slot is a 1-hour session starting at this time
export const TIME_SLOTS = [
  "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00",
  "15:00", "16:00", "17:00", "18:00", "19:00", "20:00",
];

// Sample verified tutors used while the backend tutor APIs are not ready
export const MOCK_TUTORS = [
  {
    id: "m1",
    fullName: "Eng. Chamath Samarasinghe",
    headline: "Combined Maths specialist, 8 years of A/L teaching",
    bio: "Engineering graduate who has taught A/L Combined Maths in English and Sinhala. Lessons focus on past-paper practice and clear step-by-step methods.",
    subjects: ["Combined Maths"],
    levels: ["GCE A/L"],
    hourlyRate: 2800,
    rating: 4.9,
    reviewCount: 128,
    qualifications: ["BSc Engineering (Hons), University of Moratuwa", "8 years A/L teaching experience"],
    availability: {
      Monday: ["16:00", "17:00", "18:00"],
      Wednesday: ["16:00", "17:00", "18:00"],
      Saturday: ["09:00", "10:00", "11:00", "14:00", "15:00"],
    },
    status: "verified",
  },
  {
    id: "m2",
    fullName: "Nimali Fernando",
    headline: "Physics tutor for O/L and A/L",
    bio: "Physics graduate with a patient, concept-first approach. Weekly revision sessions and exam technique.",
    subjects: ["Physics", "Science"],
    levels: ["GCE O/L", "GCE A/L"],
    hourlyRate: 2200,
    rating: 4.7,
    reviewCount: 64,
    qualifications: ["BSc Physics (Hons), University of Colombo"],
    availability: {
      Tuesday: ["15:00", "16:00", "17:00"],
      Thursday: ["15:00", "16:00", "17:00"],
      Sunday: ["09:00", "10:00", "11:00"],
    },
    status: "verified",
  },
  {
    id: "m3",
    fullName: "Ruwan Jayasuriya",
    headline: "Chemistry and Biology, A/L Bio stream",
    bio: "Medical faculty undergraduate. Small groups and one-to-one sessions with structured notes.",
    subjects: ["Chemistry", "Biology"],
    levels: ["GCE A/L"],
    hourlyRate: 2500,
    rating: 4.6,
    reviewCount: 41,
    qualifications: ["MBBS (Final year), University of Sri Jayewardenepura"],
    availability: {
      Monday: ["18:00", "19:00"],
      Friday: ["17:00", "18:00", "19:00"],
      Saturday: ["08:00", "09:00", "10:00"],
    },
    status: "verified",
  },
  {
    id: "m4",
    fullName: "Dilani Perera",
    headline: "ICT and Mathematics for O/L",
    bio: "Software engineer who tutors part-time. Practical ICT lessons and O/L maths drills.",
    subjects: ["ICT", "Mathematics"],
    levels: ["GCE O/L"],
    hourlyRate: 1500,
    rating: 4.5,
    reviewCount: 22,
    qualifications: ["BSc Information Systems (Hons)"],
    availability: {
      Tuesday: ["18:00", "19:00"],
      Thursday: ["18:00", "19:00"],
      Saturday: ["13:00", "14:00", "15:00", "16:00"],
    },
    status: "verified",
  },
  {
    id: "m5",
    fullName: "Sanduni Wickramasinghe",
    headline: "English and Commerce tutor",
    bio: "Former school teacher. Writing skills, grammar and Commerce exam preparation.",
    subjects: ["English", "Commerce"],
    levels: ["GCE O/L", "GCE A/L"],
    hourlyRate: 1800,
    rating: 4.8,
    reviewCount: 87,
    qualifications: ["BA English (Hons)", "PGDE"],
    availability: {
      Monday: ["15:00", "16:00"],
      Wednesday: ["15:00", "16:00"],
      Friday: ["15:00", "16:00"],
      Sunday: ["10:00", "11:00", "12:00"],
    },
    status: "verified",
  },
];
