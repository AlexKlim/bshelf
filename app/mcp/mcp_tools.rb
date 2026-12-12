module McpTools
  def self.all = [ SearchShelf, ListShelf, GetBook, AddBook, SetStatus, RemoveBook, ReadingStats ]

  def self.allowed_for(scopes) = all.select { scopes.include?(it.required_scope) }
end
