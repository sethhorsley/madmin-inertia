module MadminInertia
  # Computed columns on Madmin resources, worked out from the record:
  #
  #   attribute :message_count, :integer, label: "Messages",
  #     sortable: -> { query.left_joins(:messages).group(:id).order(Message.arel_table[:id].count.public_send(direction)) } do
  #     record.messages.size
  #   end
  #
  # A block without parameters gives the value (`record` is the row). Computed columns show on the
  # index and stay out of forms unless the options say otherwise. A block with a parameter is still Madmin's config block.
  # `sortable:` makes the column sortable: it runs with `query` (the index's scope, search and
  # filters applied, without ordering) and `direction` (:asc or :desc), and returns the sorted scope.
  # Grouped queries are fine: Madmin's pagination counts them.
  module ComputedAttributes
    # What value and sortable blocks can call: `record`, and `query` with `direction`.
    ValueContext = Struct.new(:record)
    SortContext = Struct.new(:query, :direction)

    module Resource
      def attribute(name, type = nil, **options, &block)
        return super unless block&.arity&.zero?

        # &nil: super would otherwise hand the value block on to Madmin as its config block.
        super(name, type, index: true, form: false, **options, value: block, &nil)
      end

      # @return [Array<String>] database columns plus attributes with a sortable: block
      def sortable_columns
        super | attributes.values.filter_map { |attribute| attribute.name.to_s if attribute.field&.options&.dig(:sortable).respond_to?(:call) }
      end
    end

    module Field
      def value(record)
        block = options[:value]
        block ? ValueContext.new(record).instance_exec(&block) : super
      end
    end
  end
end

# Madmin's library classes (not reloaded). Patched at require time, before any resource class is
# loaded, so `attribute ... do record... end` is read as a value block from the start.
Madmin::Resource.singleton_class.prepend(MadminInertia::ComputedAttributes::Resource)
Madmin::Field.prepend(MadminInertia::ComputedAttributes::Field)
