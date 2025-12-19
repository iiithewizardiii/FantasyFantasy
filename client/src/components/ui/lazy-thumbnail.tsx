import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

interface LazyThumbnailProps {
  imageId: number | null | undefined;
  alt: string;
  className?: string;
  fallback?: React.ReactNode;
}

interface ImageData {
  id: number;
  name: string;
  imageData: string;
  category?: string;
}

export function LazyThumbnail({ imageId, alt, className = "w-10 h-10 object-cover rounded border", fallback }: LazyThumbnailProps) {
  const { data: image, isLoading } = useQuery<ImageData>({
    queryKey: [`/api/images/${imageId}`],
    enabled: !!imageId,
    staleTime: 1000 * 60 * 30,
  });

  if (!imageId) {
    return fallback || null;
  }

  if (isLoading) {
    return (
      <div className={`${className} bg-muted flex items-center justify-center`}>
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!image) {
    return fallback || null;
  }

  return (
    <img
      src={image.imageData}
      alt={alt}
      className={className}
      loading="lazy"
    />
  );
}
