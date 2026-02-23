class ServiceFuture {
  constructor(mongooseQuery, queryString) {
    this.mongooseQuery = mongooseQuery;
    this.queryString = queryString;
  }

  paginate(limit = 9) {
    const page = Math.max(this.queryString.page * 1 || 1, 1);
    const skip = (page - 1) * limit;

    this.page = page;
    this.limit = limit;

    this.mongooseQuery.skip(skip).limit(limit);
    return this;
  }

  filter() {
    const queryObj = { ...this.queryString };
    const excludedFields = ["page", "sort", "keyword", "limit",'groupId'];
    excludedFields.forEach(el => delete queryObj[el]);

    // فلتر على grade
    if (this.queryString.grade) {
      queryObj.grade = this.queryString.grade;
    }

    // فلتر على payment (رقم فقط)
    if (this.queryString.payment) {
      queryObj.payment = Number(this.queryString.payment);
    }

    this.mongooseQuery.find(queryObj);
    return this;
  }

  sort() {
    if (this.queryString.sort) {
      // ممكن يكون sort=payment,-grade
      // "-" معناها descending
      const sortBy = this.queryString.sort
        .split(",")      // تفصل بين الحقول
        .map(field => field.trim())
        .join(" ");
      this.mongooseQuery.sort(sortBy);
    } else {
      this.mongooseQuery.sort("-createdAt");
    }
    return this;
  }
  search() {
    if (this.queryString.keyword) {
      const keyword = this.queryString.keyword;

      this.mongooseQuery.find({
        $or: [
          { name: { $regex: keyword, $options: "i" } },
          { phone: { $regex: keyword, $options: "i" } },
          { email: { $regex: keyword, $options: "i" } },
          { place: { $regex: keyword, $options: "i" } },
        ],
      });
    }
    return this;
  }
}

export default ServiceFuture;
