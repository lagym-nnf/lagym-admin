"use client";

import { HelpCircle, BookOpen, MessageSquare, Mail, ExternalLink } from "lucide-react";

export default function HelpPage() {
  return (
    <div className="min-h-full bg-slate-50 p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Help & Support</h1>
        <p className="text-slate-500 mt-1">Get help with using the LA GYM admin dashboard</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <HelpCard
          icon={BookOpen}
          title="Documentation"
          description="Learn how to use all features of the admin dashboard"
        />
        <HelpCard
          icon={MessageSquare}
          title="FAQs"
          description="Find answers to commonly asked questions"
        />
        <HelpCard
          icon={Mail}
          title="Contact Support"
          description="Get in touch with our support team"
        />
      </div>

      {/* Quick Start Guide */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-6">Quick Start Guide</h2>

        <div className="space-y-4">
          <GuideItem
            number={1}
            title="Create Exercises"
            description="Start by adding exercises to your library. These are the building blocks for your workouts."
          />
          <GuideItem
            number={2}
            title="Build Workouts"
            description="Combine exercises into workouts. Add YouTube URLs for video content."
          />
          <GuideItem
            number={3}
            title="Design Programs"
            description="Create fitness programs by organizing workouts into a structured schedule."
          />
          <GuideItem
            number={4}
            title="Manage Clients"
            description="Accept coaching requests and create personalized training plans for your clients."
          />
        </div>
      </div>
    </div>
  );
}

function HelpCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <button className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm text-left hover:border-primary-200 hover:shadow-md transition-all group">
      <div className="w-12 h-12 rounded-xl bg-slate-100 group-hover:bg-primary-50 flex items-center justify-center mb-4 transition-colors">
        <Icon className="h-6 w-6 text-slate-600 group-hover:text-primary-600 transition-colors" />
      </div>
      <h3 className="font-semibold text-slate-900 mb-1">{title}</h3>
      <p className="text-sm text-slate-500">{description}</p>
    </button>
  );
}

function GuideItem({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <div className="flex gap-4 p-4 rounded-xl hover:bg-slate-50 transition-colors">
      <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
        {number}
      </div>
      <div>
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500 mt-1">{description}</p>
      </div>
    </div>
  );
}
