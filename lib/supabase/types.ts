export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: "seafarer" | "company";
          is_admin: boolean;
          is_blocked: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          role: "seafarer" | "company";
          is_admin?: boolean;
          is_blocked?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          role?: "seafarer" | "company";
          is_admin?: boolean;
          is_blocked?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      news_articles: {
        Row: {
          id: string;
          title: Record<string, string>;
          body: Record<string, string>;
          tag: string | null;
          category: string;
          cover_gradient: string | null;
          cover_url: string | null;
          is_published: boolean;
          published_at: string | null;
          created_at: string;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          title: Record<string, string>;
          body: Record<string, string>;
          tag?: string | null;
          category?: string;
          cover_gradient?: string | null;
          cover_url?: string | null;
          is_published?: boolean;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          title?: Record<string, string>;
          body?: Record<string, string>;
          tag?: string | null;
          category?: string;
          cover_gradient?: string | null;
          cover_url?: string | null;
          is_published?: boolean;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      seafarers: {
        Row: {
          id: string;
          first_name: string | null;
          last_name: string | null;
          photo_url: string | null;
          nationality: string | null;
          date_of_birth: string | null;
          phone: string | null;
          rank: string | null;
          readiness_date: string | null;
          about: string | null;
          seamans_book: string | null;
          passport_no: string | null;
          passport_expiry: string | null;
          us_visa: string | null;
          schengen_visa: string | null;
          education: string | null;
          languages: string | null;
          competencies: string | null;
          seamans_book_expiry: string | null;
          diploma: string | null;
          diploma_expiry: string | null;
          service_record_book: string | null;
          medical: string | null;
          medical_expiry: string | null;
          diplomas: Diploma[] | null;
          referral_code: string | null;
          boost_until: string | null;
          is_hidden: boolean;
          updated_at: string | null;
        };
        Insert: {
          id: string;
          first_name?: string | null;
          last_name?: string | null;
          photo_url?: string | null;
          nationality?: string | null;
          date_of_birth?: string | null;
          phone?: string | null;
          rank?: string | null;
          readiness_date?: string | null;
          about?: string | null;
          seamans_book?: string | null;
          passport_no?: string | null;
          passport_expiry?: string | null;
          us_visa?: string | null;
          schengen_visa?: string | null;
          education?: string | null;
          languages?: string | null;
          competencies?: string | null;
          seamans_book_expiry?: string | null;
          diploma?: string | null;
          diploma_expiry?: string | null;
          service_record_book?: string | null;
          medical?: string | null;
          medical_expiry?: string | null;
          diplomas?: Diploma[] | null;
          referral_code?: string | null;
          boost_until?: string | null;
          is_hidden?: boolean;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          first_name?: string | null;
          last_name?: string | null;
          photo_url?: string | null;
          nationality?: string | null;
          date_of_birth?: string | null;
          phone?: string | null;
          rank?: string | null;
          readiness_date?: string | null;
          about?: string | null;
          seamans_book?: string | null;
          passport_no?: string | null;
          passport_expiry?: string | null;
          us_visa?: string | null;
          schengen_visa?: string | null;
          education?: string | null;
          languages?: string | null;
          competencies?: string | null;
          seamans_book_expiry?: string | null;
          diploma?: string | null;
          diploma_expiry?: string | null;
          service_record_book?: string | null;
          medical?: string | null;
          medical_expiry?: string | null;
          diplomas?: Diploma[] | null;
          referral_code?: string | null;
          boost_until?: string | null;
          is_hidden?: boolean;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      certificates: {
        Row: {
          id: string;
          seafarer_id: string;
          name: string;
          number: string | null;
          issue_date: string | null;
          expiry_date: string | null;
          issuing_authority: string | null;
          file_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          seafarer_id: string;
          name: string;
          number?: string | null;
          issue_date?: string | null;
          expiry_date?: string | null;
          issuing_authority?: string | null;
          file_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          seafarer_id?: string;
          name?: string;
          number?: string | null;
          issue_date?: string | null;
          expiry_date?: string | null;
          issuing_authority?: string | null;
          file_url?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      sea_experience: {
        Row: {
          id: string;
          seafarer_id: string;
          vessel_name: string;
          vessel_type: string | null;
          rank: string | null;
          company: string | null;
          flag: string | null;
          imo_number: string | null;
          dwt: string | null;
          engine: string | null;
          from_date: string | null;
          to_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          seafarer_id: string;
          vessel_name: string;
          vessel_type?: string | null;
          rank?: string | null;
          company?: string | null;
          flag?: string | null;
          imo_number?: string | null;
          dwt?: string | null;
          engine?: string | null;
          from_date?: string | null;
          to_date?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          seafarer_id?: string;
          vessel_name?: string;
          vessel_type?: string | null;
          rank?: string | null;
          company?: string | null;
          flag?: string | null;
          imo_number?: string | null;
          dwt?: string | null;
          engine?: string | null;
          from_date?: string | null;
          to_date?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      companies: {
        Row: {
          id: string;
          name: string | null;
          logo_url: string | null;
          location: string | null;
          description: string | null;
          website: string | null;
          phones: string[] | null;
          emails: string[] | null;
          crew_managers: CrewManager[] | null;
          updated_at: string | null;
          is_verified: boolean;
          referral_code: string | null;
          registry_no?: string | null;
          social_url?: string | null;
          contact_person?: string | null;
          onboarded_at?: string | null;
          access_status?: "pending" | "approved" | "rejected";
          access_note?: string | null;
          access_decided_at?: string | null;
        };
        Insert: {
          id: string;
          name?: string | null;
          logo_url?: string | null;
          location?: string | null;
          description?: string | null;
          website?: string | null;
          phones?: string[] | null;
          emails?: string[] | null;
          crew_managers?: CrewManager[] | null;
          updated_at?: string | null;
          is_verified?: boolean;
          referral_code?: string | null;
        };
        Update: {
          id?: string;
          name?: string | null;
          logo_url?: string | null;
          location?: string | null;
          description?: string | null;
          website?: string | null;
          phones?: string[] | null;
          emails?: string[] | null;
          crew_managers?: CrewManager[] | null;
          updated_at?: string | null;
          is_verified?: boolean;
          referral_code?: string | null;
        };
        Relationships: [];
      };
      vacancies: {
        Row: {
          id: string;
          company_id: string;
          title: string;
          rank: string | null;
          vessel_type: string | null;
          salary_from: number | null;
          salary_to: number | null;
          salary_period: string;
          currency: string;
          contract_duration: string | null;
          joining_date: string | null;
          description: string | null;
          is_active: boolean;
          is_imported: boolean;
          source_url: string | null;
          apply_url: string | null;
          crew_preference: string[];
          contact_email: string | null;
          contact_phone: string | null;
          country: string | null;
          region: string | null;
          city: string | null;
          postal_code: string | null;
          valid_through: string | null;
          views_count: number;
          created_at: string;
          updated_at: string | null;
          featured_until: string | null;
          telegram_message_id: number | null;
          // Publish queue (20261017000000): release time of a vacancy the
          // Telegram collector queued, and whether its release sends alerts.
          publish_at: string | null;
          publish_alerts: boolean;
        };
        Insert: {
          id?: string;
          company_id: string;
          title: string;
          rank?: string | null;
          vessel_type?: string | null;
          salary_from?: number | null;
          salary_to?: number | null;
          salary_period?: string;
          currency?: string;
          contract_duration?: string | null;
          joining_date?: string | null;
          description?: string | null;
          is_active?: boolean;
          is_imported?: boolean;
          source_url?: string | null;
          apply_url?: string | null;
          crew_preference?: string[];
          contact_email?: string | null;
          contact_phone?: string | null;
          country?: string | null;
          region?: string | null;
          city?: string | null;
          postal_code?: string | null;
          valid_through?: string | null;
          views_count?: number;
          created_at?: string;
          updated_at?: string | null;
          featured_until?: string | null;
          telegram_message_id?: number | null;
          publish_at?: string | null;
          publish_alerts?: boolean;
        };
        Update: {
          id?: string;
          company_id?: string;
          title?: string;
          rank?: string | null;
          vessel_type?: string | null;
          salary_from?: number | null;
          salary_to?: number | null;
          salary_period?: string;
          currency?: string;
          contract_duration?: string | null;
          joining_date?: string | null;
          description?: string | null;
          is_active?: boolean;
          is_imported?: boolean;
          source_url?: string | null;
          apply_url?: string | null;
          crew_preference?: string[];
          contact_email?: string | null;
          contact_phone?: string | null;
          country?: string | null;
          region?: string | null;
          city?: string | null;
          postal_code?: string | null;
          valid_through?: string | null;
          views_count?: number;
          created_at?: string;
          updated_at?: string | null;
          featured_until?: string | null;
          telegram_message_id?: number | null;
          publish_at?: string | null;
          publish_alerts?: boolean;
        };
        Relationships: [];
      };
      applications: {
        Row: {
          id: string;
          vacancy_id: string;
          seafarer_id: string;
          cover_letter: string | null;
          status: string;
          stage: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          vacancy_id: string;
          seafarer_id: string;
          cover_letter?: string | null;
          status?: string;
          stage?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          vacancy_id?: string;
          seafarer_id?: string;
          cover_letter?: string | null;
          status?: string;
          stage?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      seafarer_telegram: {
        Row: {
          seafarer_id: string;
          chat_id: number;
          lang: string | null;
          linked_at: string;
        };
        Insert: {
          seafarer_id: string;
          chat_id: number;
          lang?: string | null;
          linked_at?: string;
        };
        Update: {
          seafarer_id?: string;
          chat_id?: number;
          lang?: string | null;
          linked_at?: string;
        };
        Relationships: [];
      };
      cv_share_tokens: {
        Row: {
          token: string;
          seafarer_id: string;
          application_id: string | null;
          vacancy_id: string | null;
          sent_to: string | null;
          created_at: string;
          expires_at: string;
          revoked_at: string | null;
          opened_at: string | null;
          opened_count: number;
        };
        Insert: {
          token: string;
          seafarer_id: string;
          application_id?: string | null;
          vacancy_id?: string | null;
          sent_to?: string | null;
          created_at?: string;
          expires_at?: string;
          revoked_at?: string | null;
          opened_at?: string | null;
          opened_count?: number;
        };
        Update: {
          token?: string;
          seafarer_id?: string;
          application_id?: string | null;
          vacancy_id?: string | null;
          sent_to?: string | null;
          created_at?: string;
          expires_at?: string;
          revoked_at?: string | null;
          opened_at?: string | null;
          opened_count?: number;
        };
        Relationships: [];
      };
      telegram_link_codes: {
        Row: {
          code: string;
          seafarer_id: string;
          lang: string | null;
          created_at: string;
          expires_at: string;
          used_at: string | null;
        };
        Insert: {
          code: string;
          seafarer_id: string;
          lang?: string | null;
          created_at?: string;
          expires_at?: string;
          used_at?: string | null;
        };
        Update: {
          code?: string;
          seafarer_id?: string;
          lang?: string | null;
          created_at?: string;
          expires_at?: string;
          used_at?: string | null;
        };
        Relationships: [];
      };
      // One row per attempt to buy the Word export of a CV. Readable by its
      // owner; written only by the service role, so a browser cannot declare
      // itself paid. See supabase/migrations/20261004000000_cv_word_purchases.
      cv_word_purchases: {
        Row: {
          id: string;
          seafarer_id: string;
          email: string;
          status: string;
          price_usd: number | null;
          paid_at: string | null;
          paid_amount: number | null;
          paid_currency: string | null;
          paid_ref: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          seafarer_id: string;
          email: string;
          status?: string;
          price_usd?: number | null;
          paid_at?: string | null;
          paid_amount?: number | null;
          paid_currency?: string | null;
          paid_ref?: string | null;
          created_at?: string;
        };
        Update: {
          status?: string;
          paid_at?: string | null;
          paid_amount?: number | null;
          paid_currency?: string | null;
          paid_ref?: string | null;
        };
        Relationships: [];
      };
      // Seafarer subscriptions: 3/6/12 months of contacts and CV files. Read by
      // the owner only; every write is the service role (checkout route,
      // payment webhook, admin). See 20261026000000_seafarer_subscriptions.
      seafarer_subscriptions: {
        Row: {
          id: string;
          seafarer_id: string;
          plan: "1m" | "3m" | "6m" | "12m";
          months: number;
          price_usd: number;
          email: string;
          status: "pending" | "paid" | "refunded";
          starts_at: string | null;
          paid_until: string | null;
          paid_at: string | null;
          paid_amount: number | null;
          paid_currency: string | null;
          paid_ref: string | null;
          created_at: string;
          /** Page the checkout started from (20261104000000_subscription_source). */
          source: string | null;
        };
        Insert: {
          id?: string;
          seafarer_id: string;
          plan: "1m" | "3m" | "6m" | "12m";
          months: number;
          price_usd: number;
          email: string;
          status?: "pending" | "paid" | "refunded";
          starts_at?: string | null;
          paid_until?: string | null;
          paid_at?: string | null;
          paid_amount?: number | null;
          paid_currency?: string | null;
          paid_ref?: string | null;
          created_at?: string;
          source?: string | null;
        };
        Update: {
          email?: string;
          price_usd?: number;
          status?: "pending" | "paid" | "refunded";
          starts_at?: string | null;
          paid_until?: string | null;
          paid_at?: string | null;
          paid_amount?: number | null;
          paid_currency?: string | null;
          paid_ref?: string | null;
          created_at?: string;
          source?: string | null;
        };
        Relationships: [];
      };
      saved_vacancies: {
        Row: {
          vacancy_id: string;
          seafarer_id: string;
          created_at: string;
        };
        Insert: {
          vacancy_id: string;
          seafarer_id: string;
          created_at?: string;
        };
        Update: {
          vacancy_id?: string;
          seafarer_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      forum_topics: {
        Row: {
          id: string;
          user_id: string | null;
          author_name: string | null;
          is_anonymous: boolean;
          title: Record<string, string>;
          content: Record<string, string>;
          category_id: string | null;
          is_pinned: boolean;
          created_at: string;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          author_name?: string | null;
          is_anonymous?: boolean;
          title: Record<string, string>;
          content: Record<string, string>;
          category_id?: string | null;
          is_pinned?: boolean;
          created_at?: string;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          author_name?: string | null;
          is_anonymous?: boolean;
          title?: Record<string, string>;
          content?: Record<string, string>;
          category_id?: string | null;
          is_pinned?: boolean;
          created_at?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      forum_categories: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      forum_posts: {
        Row: {
          id: string;
          topic_id: string;
          user_id: string | null;
          author_name: string | null;
          is_anonymous: boolean;
          content: string;
          parent_id: string | null;
          created_at: string;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          topic_id: string;
          user_id?: string | null;
          author_name?: string | null;
          is_anonymous?: boolean;
          content: string;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          topic_id?: string;
          user_id?: string | null;
          author_name?: string | null;
          is_anonymous?: boolean;
          content?: string;
          parent_id?: string | null;
          created_at?: string;
          updated_at?: string | null;
        };
        Relationships: [];
      };
      news_comments: {
        Row: {
          id: string;
          article_id: string;
          author_name: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          article_id: string;
          author_name: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          article_id?: string;
          author_name?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          user_id: string | null;
          name: string | null;
          email: string | null;
          subject: string | null;
          content: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name?: string | null;
          email?: string | null;
          subject?: string | null;
          content: string;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name?: string | null;
          email?: string | null;
          subject?: string | null;
          content?: string;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      collector_runs: {
        Row: {
          id: string;
          started_at: string;
          finished_at: string | null;
          trigger_kind: string;
          ok: boolean;
          sources: number;
          fetched: number;
          fresh: number;
          scanned: number;
          drafts: number;
          published: number;
          errors: number;
          error_detail: string | null;
          report: unknown;
        };
        Insert: {
          id?: string;
          started_at?: string;
          finished_at?: string | null;
          trigger_kind?: string;
          ok?: boolean;
          sources?: number;
          fetched?: number;
          fresh?: number;
          scanned?: number;
          drafts?: number;
          published?: number;
          errors?: number;
          error_detail?: string | null;
          report?: unknown;
        };
        Update: {
          id?: string;
          started_at?: string;
          finished_at?: string | null;
          trigger_kind?: string;
          ok?: boolean;
          sources?: number;
          fetched?: number;
          fresh?: number;
          scanned?: number;
          drafts?: number;
          published?: number;
          errors?: number;
          error_detail?: string | null;
          report?: unknown;
        };
        Relationships: [];
      };
      service_requests: {
        Row: {
          id: string;
          user_id: string | null;
          package_code: string;
          package_label: string;
          price_eur: number | null;
          price_usd: number | null;
          name: string | null;
          email: string;
          phone: string | null;
          rank: string | null;
          fleet: string | null;
          note: string | null;
          lang: string | null;
          status: string;
          admin_note: string | null;
          created_at: string;
          handled_at: string | null;
          cv_path: string | null;
          cv_name: string | null;
          cv_size: number | null;
          pay_clicked_at: string | null;
          paid_at: string | null;
          paid_amount: number | null;
          paid_currency: string | null;
          paid_ref: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          package_code: string;
          package_label: string;
          price_eur?: number | null;
          price_usd?: number | null;
          name?: string | null;
          email: string;
          phone?: string | null;
          rank?: string | null;
          fleet?: string | null;
          note?: string | null;
          lang?: string | null;
          status?: string;
          admin_note?: string | null;
          created_at?: string;
          handled_at?: string | null;
          cv_path?: string | null;
          cv_name?: string | null;
          cv_size?: number | null;
          pay_clicked_at?: string | null;
          paid_at?: string | null;
          paid_amount?: number | null;
          paid_currency?: string | null;
          paid_ref?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          package_code?: string;
          package_label?: string;
          price_eur?: number | null;
          price_usd?: number | null;
          name?: string | null;
          email?: string;
          phone?: string | null;
          rank?: string | null;
          fleet?: string | null;
          note?: string | null;
          lang?: string | null;
          status?: string;
          admin_note?: string | null;
          created_at?: string;
          handled_at?: string | null;
          cv_path?: string | null;
          cv_name?: string | null;
          cv_size?: number | null;
          pay_clicked_at?: string | null;
          paid_at?: string | null;
          paid_amount?: number | null;
          paid_currency?: string | null;
          paid_ref?: string | null;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          title: string;
          body: string | null;
          link: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          title: string;
          body?: string | null;
          link?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: string;
          title?: string;
          body?: string | null;
          link?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      job_alerts: {
        Row: {
          seafarer_id: string;
          rank: string;
          created_at: string;
        };
        Insert: {
          seafarer_id: string;
          rank: string;
          created_at?: string;
        };
        Update: {
          seafarer_id?: string;
          rank?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      job_alert_vessels: {
        Row: {
          seafarer_id: string;
          vessel_key: string;
          created_at: string;
        };
        Insert: {
          seafarer_id: string;
          vessel_key: string;
          created_at?: string;
        };
        Update: {
          seafarer_id?: string;
          vessel_key?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      conversations: {
        Row: {
          id: string;
          company_id: string;
          seafarer_id: string;
          application_id: string | null;
          last_message_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          seafarer_id: string;
          application_id?: string | null;
          last_message_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_id?: string;
          seafarer_id?: string;
          application_id?: string | null;
          last_message_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      fx_rates: {
        Row: {
          pair: string;
          rate: number;
          rate_buy: number | null;
          rate_sell: number | null;
          source: string;
          source_date: string | null;
          fetched_at: string;
        };
        Insert: {
          pair: string;
          rate: number;
          rate_buy?: number | null;
          rate_sell?: number | null;
          source?: string;
          source_date?: string | null;
          fetched_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["fx_rates"]["Insert"]>;
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_id: string;
          body: string;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_id: string;
          body: string;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          conversation_id?: string;
          sender_id?: string;
          body?: string;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      chat_email_log: {
        Row: {
          conversation_id: string;
          recipient_id: string;
          sent_at: string;
        };
        Insert: {
          conversation_id: string;
          recipient_id: string;
          sent_at?: string;
        };
        Update: {
          conversation_id?: string;
          recipient_id?: string;
          sent_at?: string;
        };
        Relationships: [];
      };
      referrals: {
        Row: {
          id: string;
          referrer_id: string;
          referred_id: string;
          status: "pending" | "completed";
          created_at: string;
          completed_at: string | null;
          reminder_sent_at: string | null;
        };
        Insert: {
          id?: string;
          referrer_id: string;
          referred_id: string;
          status?: "pending" | "completed";
          created_at?: string;
          completed_at?: string | null;
          reminder_sent_at?: string | null;
        };
        Update: {
          id?: string;
          referrer_id?: string;
          referred_id?: string;
          status?: "pending" | "completed";
          created_at?: string;
          completed_at?: string | null;
          reminder_sent_at?: string | null;
        };
        Relationships: [];
      };
    };
    // What other people may read about a seafarer (20261028010000): the base
    // tables are the owner's and admins' only.
    Views: {
      seafarer_public: {
        Row: {
          id: string;
          first_name: string | null;
          last_name: string | null;
          photo_url: string | null;
          nationality: string | null;
          rank: string | null;
          readiness_date: string | null;
          about: string | null;
          updated_at: string | null;
          boost_until: string | null;
        };
        Relationships: [];
      };
      certificate_public: {
        Row: {
          id: string;
          seafarer_id: string;
          name: string;
          issuing_authority: string | null;
          issue_date: string | null;
          expiry_date: string | null;
        };
        Relationships: [];
      };
      sea_experience_public: {
        Row: {
          id: string;
          seafarer_id: string;
          vessel_name: string;
          vessel_type: string | null;
          rank: string | null;
          company: string | null;
          flag: string | null;
          from_date: string | null;
          to_date: string | null;
          dwt: string | null;
          engine: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      increment_vacancy_views: {
        Args: { vid: string };
        Returns: undefined;
      };
      filter_admin_ids: {
        Args: { ids: string[] };
        Returns: string[];
      };
      referrer_by_code: {
        Args: { code: string };
        Returns: string | null;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

// Convenience types
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Seafarer = Database["public"]["Tables"]["seafarers"]["Row"];
export type Certificate = Database["public"]["Tables"]["certificates"]["Row"];
export type SeaExperience = Database["public"]["Tables"]["sea_experience"]["Row"];
export type Diploma = {
  name: string;
  number: string;
  expiry: string;
};

export type CrewManager = {
  name: string;
  department: string;
  phone: string;
  email: string;
};

export type Company = Database["public"]["Tables"]["companies"]["Row"];
export type Vacancy = Database["public"]["Tables"]["vacancies"]["Row"];
export type ForumTopic = Database["public"]["Tables"]["forum_topics"]["Row"];
export type ForumCategory = Database["public"]["Tables"]["forum_categories"]["Row"];
export type ForumPost = Database["public"]["Tables"]["forum_posts"]["Row"];
export type NewsArticle = Database["public"]["Tables"]["news_articles"]["Row"];
export type Application = Database["public"]["Tables"]["applications"]["Row"];
export type SavedVacancy = Database["public"]["Tables"]["saved_vacancies"]["Row"];
export type NewsComment = Database["public"]["Tables"]["news_comments"]["Row"];
export type Referral = Database["public"]["Tables"]["referrals"]["Row"];
export type ServiceRequest = Database["public"]["Tables"]["service_requests"]["Row"];
