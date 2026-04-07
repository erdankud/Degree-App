import SearchInput from '@/components/SearchInput'

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-4">
      <p className="text-xs tracking-[0.3em] uppercase text-[#555] mb-6 font-medium">
        Degree Navigator
      </p>
      <h1 className="text-3xl font-light text-white mb-8 text-center">
        What do you want to learn?
      </h1>
      <SearchInput />
    </main>
  )
}
