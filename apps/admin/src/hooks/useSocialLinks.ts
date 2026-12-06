import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { socialLinksService } from "@/services/social-links.service";
import {
  SocialLink,
  SocialLinkPayload,
  SocialLinkUpdatePayload,
} from "@/models/social-link";

export const SOCIAL_LINKS_KEY = ["social-links"];

const EMPTY: SocialLink[] = [];

export function useSocialLinks() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: SOCIAL_LINKS_KEY });

  const query = useQuery({
    queryKey: SOCIAL_LINKS_KEY,
    queryFn: () => socialLinksService.list(),
  });

  const createMutation = useMutation({
    meta: { successMessage: "Social link added" },
    mutationFn: (payload: SocialLinkPayload) =>
      socialLinksService.create(payload),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    meta: { successMessage: "Social link updated" },
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: SocialLinkUpdatePayload;
    }) => socialLinksService.update(id, payload),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation({
    meta: { successMessage: "Social link deleted" },
    mutationFn: (id: string) => socialLinksService.remove(id),
    onSuccess: invalidate,
  });

  return {
    links: query.data ?? EMPTY,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createLink: createMutation.mutateAsync,
    updateLink: updateMutation.mutateAsync,
    deleteLink: deleteMutation.mutateAsync,
    isDeleting: deleteMutation.isPending,
  };
}
