import { redirect } from "next/navigation";

// "Зарлал удирдах" нь "Зарлал" (/notices) хуудсанд нэгдсэн
export default function Page() {
  redirect("/notices");
}
