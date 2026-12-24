import { useState, useEffect, useCallback } from "react";
import useEmblaCarousel from 'embla-carousel-react';
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Calendar, MapPin, Loader2 } from "lucide-react";
import { format } from "date-fns";
import InlineRSVPForm from "@/components/events/InlineRSVPForm";
import QRCodeDisplay from "@/components/events/QRCodeDisplay";
import { cn } from "@/lib/utils";

interface Event {
  id: string;
  title: string;
  description: string;
  event_date: string | null;
  location?: string;
  badge?: string;
  webinar_video_url?: string;
}

interface Registration {
  id: string;
  qr_code: string;
  first_name: string;
  last_name: string;
  email: string;
}

const AnnouncementsCarousel = () => {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [existingRegistration, setExistingRegistration] = useState<Registration | null>(null);
  const [checkingRegistration, setCheckingRegistration] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [registrationStatuses, setRegistrationStatuses] = useState<Record<string, Registration | null>>({});
  const [loadingStatuses, setLoadingStatuses] = useState(true);

  // Embla Carousel
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: 'center' });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scrollSnaps, setScrollSnaps] = useState<number[]>([]);

  // Setup carousel event listeners
  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    
    setScrollSnaps(emblaApi.scrollSnapList());
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  // ---------------------------
  // Load Active Events
  // ---------------------------
  const loadEvents = async () => {
    setLoadingEvents(true);
    try {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("is_active", true)
        .order("event_date", { ascending: true });

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error("Error loading events:", error);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  // Check registration status for all events when events load or user changes
  useEffect(() => {
    if (events.length > 0 && user) {
      checkAllRegistrations();
    } else {
      setLoadingStatuses(false);
    }
  }, [events, user]);

  // Check registration status for ALL events
  const checkAllRegistrations = async () => {
    if (!user || events.length === 0) {
      setLoadingStatuses(false);
      return;
    }

    setLoadingStatuses(true);
    const statuses: Record<string, Registration | null> = {};

    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name, email")
        .eq("id", user.id)
        .maybeSingle();

      const userEmail = profile?.email || user.email || "";

      for (const event of events) {
        const { data: reg, error } = await supabase
          .from("event_registrations")
          .select("id, qr_code, first_name, last_name, email")
          .eq("event_id", event.id)
          .or(`user_id.eq.${user.id},email.eq.${userEmail}`)
          .maybeSingle();

        if (!error && reg) {
          statuses[event.id] = reg;
        } else {
          statuses[event.id] = null;
        }
      }

      setRegistrationStatuses(statuses);
    } catch (error) {
      console.error("Error checking registrations:", error);
    } finally {
      setLoadingStatuses(false);
    }
  };

  // ---------------------------
  // Check if user already registered for the event
  // ---------------------------
  const checkExistingRegistration = async (eventId: string): Promise<Registration | null> => {
    if (!user) return null;
    setCheckingRegistration(true);

    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("first_name, last_name, email")
        .eq("id", user.id)
        .maybeSingle();

      const userEmail = profile?.email || user.email || "";

      const { data: reg, error } = await supabase
        .from("event_registrations")
        .select("id, qr_code, first_name, last_name, email")
        .eq("event_id", eventId)
        .or(`user_id.eq.${user.id},email.eq.${userEmail}`)
        .maybeSingle();

      if (error && error.code !== "PGRST116") throw error;

      setExistingRegistration(reg || null);
      return reg || null;
    } catch (error) {
      console.error("Error checking registration:", error);
      setExistingRegistration(null);
      return null;
    } finally {
      setCheckingRegistration(false);
    }
  };

  // ---------------------------
  // When "Register Now" button is clicked
  // ---------------------------
  const handleRegisterClick = async (event: Event) => {
    if (event.webinar_video_url) {
      window.open(event.webinar_video_url, "_blank");
      return;
    }

    if (!user) {
      alert("Please log in to register for this event.");
      return;
    }

    // Open dialog - will show registration form since no existing registration
    setSelectedEvent(event);
    setExistingRegistration(null);
  };

  const handleShowQRCode = (event: Event, registration: Registration) => {
    setSelectedEvent(event);
    setExistingRegistration(registration);
  };

  const handleRSVPSuccess = async () => {
    if (selectedEvent) {
      const reg = await checkExistingRegistration(selectedEvent.id);
      setExistingRegistration(reg);
      // Update the statuses state
      if (reg) {
        setRegistrationStatuses(prev => ({
          ...prev,
          [selectedEvent.id]: reg
        }));
      }
    }
  };

  if (loadingEvents || events.length === 0) return null;

  return (
    <section aria-labelledby="events" className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      <h2 id="events" className="text-lg font-semibold text-gray-900">
        Events and updates
      </h2>

      <div className="mt-3 overflow-hidden" ref={emblaRef}>
        <div className="-ml-4 flex">
          {events.map((event) => {
            const registration = registrationStatuses[event.id];
            return (
              <article key={event.id} className="flex min-w-0 flex-[0_0_100%] flex-col pl-4">
                {event.badge && <p className="text-sm font-medium text-buddy-700">{event.badge}</p>}
                <h3 className="text-[17px] font-semibold text-gray-900">{event.title}</h3>
                <p className="mt-1 text-[15px] leading-6 text-gray-600">{event.description}</p>
                {(event.event_date || event.location) && (
                  <div className="mt-3 space-y-1.5 text-[15px] text-gray-600">
                    {event.event_date && (
                      <p className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {format(new Date(event.event_date), "PPP")}
                      </p>
                    )}
                    {event.location && (
                      <p className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {event.location}
                      </p>
                    )}
                  </div>
                )}
                <Button
                  variant="outline"
                  className="mt-4 h-11 border-gray-300 text-[15px]"
                  disabled={loadingStatuses}
                  onClick={() =>
                    registration ? handleShowQRCode(event, registration) : handleRegisterClick(event)
                  }
                >
                  {loadingStatuses
                    ? "Loading..."
                    : registration
                      ? "Show QR code"
                      : event.webinar_video_url
                        ? "Watch"
                        : "Register"}
                </Button>
              </article>
            );
          })}
        </div>
      </div>

      {events.length > 1 && (
        <div className="-mb-3 mt-1 flex justify-center">
          {scrollSnaps.map((_, index) => (
            <button
              key={index}
              className="flex h-11 w-8 items-center justify-center"
              onClick={() => emblaApi?.scrollTo(index)}
              aria-label={`Go to event ${index + 1}`}
              aria-current={index === selectedIndex}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  index === selectedIndex ? "bg-buddy-600" : "bg-gray-300"
                )}
              />
            </button>
          ))}
        </div>
      )}

      {/* RSVP / QR Modal */}
      <Dialog open={!!selectedEvent} onOpenChange={(open) => !open && setSelectedEvent(null)}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{existingRegistration ? "Your Event QR Code" : "Event Registration"}</DialogTitle>
            <DialogDescription>{selectedEvent?.title}</DialogDescription>
          </DialogHeader>

          <div className="mt-4">
            {checkingRegistration ? (
              <div className="flex justify-center items-center py-8 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                Checking registration...
              </div>
            ) : selectedEvent && existingRegistration ? (
              <QRCodeDisplay
                qrCode={existingRegistration.qr_code}
                eventTitle={selectedEvent.title}
                userName={`${existingRegistration.first_name} ${existingRegistration.last_name}`}
              />
            ) : selectedEvent ? (
              <InlineRSVPForm
                eventId={selectedEvent.id}
                eventTitle={selectedEvent.title}
                onSuccess={handleRSVPSuccess}
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default AnnouncementsCarousel;
