/**
 * @deprecated Step 1 compatibility shim.
 * All data now flows through StudentOsProvider, which uses Supabase when
 * configured and an explicitly labelled demo workspace otherwise.
 */
export { StudentOsProvider as DemoDataProvider, useStudentOs as useDemoData } from "@/providers/StudentOsProvider";
