-- Trigger types regeneration by adding a comment to profiles table
COMMENT ON TABLE public.profiles IS 'User profile information';

-- Ensure all tables have proper comments for better documentation
COMMENT ON TABLE public.lab_works IS 'User lab work submissions';
COMMENT ON TABLE public.hosted_exams IS 'Hosted exam configurations';
COMMENT ON TABLE public.student_exam_sessions IS 'Student exam session records';
COMMENT ON TABLE public.theme_settings IS 'User theme preferences';