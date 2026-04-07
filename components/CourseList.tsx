import type { Category, Course } from '@/lib/types'

type Props = {
  categories: Category[]
  selectedCourse: Course | null
  onSelect: (course: Course) => void
}

export default function CourseList({ categories, selectedCourse, onSelect }: Props) {
  return (
    <div className="overflow-y-auto h-full py-2">
      {categories.map((cat) => (
        <div key={cat.name} className="mb-6">
          <p className="text-[11px] tracking-[0.2em] uppercase text-[#555] mb-2 px-4">
            {cat.name} · {cat.courses.length} courses
          </p>
          <div className="flex flex-col gap-1 px-2">
            {cat.courses.map((course) => {
              const isActive = selectedCourse?.code === course.code
              return (
                <button
                  key={course.code}
                  onClick={() => onSelect(course)}
                  className={`text-left rounded-md px-3 py-2.5 border transition-colors ${
                    isActive
                      ? 'bg-[#1a2a3a] border-[#3b82f6] text-white'
                      : 'bg-[#111] border-[#1e1e1e] text-[#aaa] hover:border-[#333] hover:text-white'
                  }`}
                >
                  <p className="text-[11px] text-[#555] mb-0.5">{course.code}</p>
                  <p className="text-[13px] font-medium leading-tight">{course.name}</p>
                  {course.tags.length > 0 && (
                    <div className="flex gap-1 mt-1.5 flex-wrap">
                      {course.tags.slice(0, 2).map((tag) => (
                        <span key={tag} className="text-[11px] bg-[#1a1a1a] text-[#666] px-2 py-0.5 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
