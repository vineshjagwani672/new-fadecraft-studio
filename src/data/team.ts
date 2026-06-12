export type TeamMember = {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string;
};

export const TEAM: TeamMember[] = [
  {
    id: "1",
    name: "Zain Alvi",
    role: "Lead Barber · Fades",
    bio: "Specialist in skin fades, texture styling, and razor line architecture.",
    image: "https://images.unsplash.com/photo-1635273051937-a0ddef9573b6?w=800&auto=format&fit=crop",
  },
  {
    id: "2",
    name: "Rayan Qureshi",
    role: "Master Barber · Beards",
    bio: "Beard geometry, hot towel rituals, and executive grooming sessions.",
    image: "https://images.unsplash.com/photo-1593702288056-7927b442d0fa?w=800&auto=format&fit=crop",
  },
  {
    id: "3",
    name: "Saad Mirza",
    role: "Creative Director",
    bio: "Shapes modern silhouettes for shoots, weddings, and everyday confidence.",
    image: "https://images.unsplash.com/photo-1659355751282-5ca7807af9e9?w=800&auto=format&fit=crop",
  },
];