module CollectionSerializer
  def self.list(user)
    collections = user.collections.order(:created_at, :id).to_a
    counts = CollectionBook.where(collection_id: collections.map(&:id)).group(:collection_id).count
    covers = covers_for(collections.map(&:id))
    collections.map { summary(it, counts.fetch(it.id, 0), covers.fetch(it.id, [])) }
  end

  def self.summary(collection, count, covers)
    {
      id: collection.uuid,
      name: collection.name,
      description: collection.description,
      count:,
      covers: covers.map { cover(it) },
      created_at: collection.created_at,
      updated_at: collection.updated_at
    }
  end

  def self.detail(collection, user)
    books = collection.books.reorder("collection_books.id").includes(editions: :reading).to_a
    summary(collection, books.size, books.first(Collection::COVERS))
      .merge(books: Shelf.new(user).summaries_of(books))
  end

  def self.single(collection, user)
    books = collection.books.reorder("collection_books.id").limit(Collection::COVERS).to_a
    summary(collection, collection.collection_books.count, books)
  end

  def self.ref(collection) = { id: collection.uuid, name: collection.name }

  def self.cover(book)
    {
      id: book.uuid,
      title: book.title,
      author: book.author,
      cover_url: book.cover_url,
      cloth: book.cloth || Cloth.for_uuid(book.uuid),
      cloth_color: book.cloth_color
    }
  end

  # The first books of each collection, in the order they were added, with one query.
  def self.covers_for(collection_ids)
    return {} if collection_ids.empty?

    ranked = CollectionBook.where(collection_id: collection_ids)
      .select("collection_books.*, row_number() OVER (PARTITION BY collection_id ORDER BY id) AS rank")
    rows = CollectionBook.from(ranked, :collection_books).where("rank <= ?", Collection::COVERS).order(:id).to_a
    books = Book.where(id: rows.map(&:book_id)).index_by(&:id)
    rows.group_by(&:collection_id).transform_values { |group| group.map { books.fetch(it.book_id) } }
  end
end
