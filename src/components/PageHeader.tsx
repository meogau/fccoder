interface PageHeaderProps {
  title: string
  command: string
  children?: React.ReactNode
}

/** Compact page header: title plus the command line it "runs". */
export default function PageHeader({ title, command, children }: PageHeaderProps) {
  return (
    <section className="pt-12 pb-8 bg-cyber-darker/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-mono text-neon-green break-words">
          <span className="text-cyber-gray">// </span>
          {title}
        </h1>
        <p className="mt-3 text-sm sm:text-base text-cyber-gray font-mono break-words">
          <span className="text-neon-green">$</span> {command}
        </p>
        {children}
      </div>
    </section>
  )
}
